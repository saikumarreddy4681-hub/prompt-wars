const { GoogleGenerativeAI } = require('@google/generative-ai');
const { tokenize } = require('./descriptionDetective');

const buildFallbackQuestions = ({ lostItem, foundItem }) => {
  const category = (foundItem.category || lostItem.category || '').toLowerCase();
  const questions = [
    {
      questionId: 'q_distinctive_mark',
      prompt: 'Describe a specific mark, scratch, sticker, keychain, or custom accessory on your item that is not obvious at first glance.',
      category: 'distinctive_feature',
      expectedClue: `${(foundItem.distinctiveFeatures || []).join(', ')} ${foundItem.privateVerificationNotes || ''}`.trim(),
    },
    {
      questionId: 'q_contents_or_detail',
      prompt:
        category.includes('backpack') || category.includes('bag') || category.includes('wallet')
          ? 'What specific items or compartments were inside when you lost it?'
          : category.includes('electronic')
          ? 'What wallpaper, engraving, case detail, or protective accessory was on this device?'
          : 'Provide an additional identifying characteristic that was not mentioned in your public report.',
      category: 'hidden_detail',
      expectedClue: `${foundItem.privateVerificationNotes || ''} ${foundItem.description || ''}`.trim(),
    },
    {
      questionId: 'q_brand_or_purchase',
      prompt: 'What exact brand, model, or secondary color accent appears on the item (e.g., zipper, lining, strap, or inner label)?',
      category: 'secondary_attribute',
      expectedClue: `${foundItem.imageAnalysis?.brandOrText || ''} ${(foundItem.imageAnalysis?.secondaryColors || []).join(', ')} ${foundItem.description || ''}`.trim(),
    },
  ];
  return questions;
};

const generateVerificationQuestions = async ({ lostItem, foundItem }) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const fallback = buildFallbackQuestions({ lostItem, foundItem });

  if (!apiKey) {
    return { mode: 'fallback', questions: fallback };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' });
    const prompt = `You are Agent 5 (Verification & Recovery Agent). Generate 3 private ownership verification questions for a claimant who lost a "${lostItem.itemName}".
DO NOT reveal private details from the found report in the questions themselves! Ask open-ended questions that only the true owner can answer accurately.
Found item context (keep secret from question text):
- Category: ${foundItem.category}
- Description: ${foundItem.description}
- Distinctive features: ${(foundItem.distinctiveFeatures || []).join(', ')}
- Private finder notes: ${foundItem.privateVerificationNotes || 'None'}

Return ONLY valid JSON array of 3 objects:
[
  { "questionId": "q1", "prompt": "question text", "category": "distinctive_feature", "expectedClue": "short secret reference clue" }
]`;
    const result = await model.generateContent(prompt);
    const cleaned = result.response.text().trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return {
        mode: 'gemini',
        questions: parsed.slice(0, 4).map((q, idx) => ({
          questionId: q.questionId || `q_${idx + 1}`,
          prompt: q.prompt,
          category: q.category || 'verification',
          expectedClue: q.expectedClue || fallback[idx]?.expectedClue || '',
        })),
      };
    }
    return { mode: 'fallback', questions: fallback };
  } catch (err) {
    return { mode: 'fallback', questions: fallback };
  }
};

const evaluateVerificationAnswers = async ({ questions = [], privateAnswers = [], foundItem, lostItem }) => {
  const start = Date.now();
  const flaggedInconsistencies = [];
  let matchedClues = 0;
  let totalCheckable = 0;

  const referenceCorpus = new Set(
    tokenize(
      `${foundItem.itemName} ${foundItem.description} ${(foundItem.distinctiveFeatures || []).join(' ')} ${
        foundItem.privateVerificationNotes || ''
      } ${foundItem.imageAnalysis?.visualSummary || ''} ${foundItem.imageAnalysis?.brandOrText || ''} ${
        lostItem?.optionalIdentifyingDetails || ''
      }`
    )
  );

  for (const ans of privateAnswers) {
    const text = (ans.answer || '').trim();
    if (text.length < 3) {
      flaggedInconsistencies.push(`Answer for "${ans.questionId}" is too brief or vague.`);
      continue;
    }

    const qObj = questions.find((q) => q.questionId === ans.questionId);
    const clueTokens = new Set([...tokenize(qObj?.expectedClue || ''), ...referenceCorpus]);
    const ansTokens = tokenize(text);
    const hits = ansTokens.filter((t) => clueTokens.has(t));

    totalCheckable += 1;
    if (hits.length > 0) {
      matchedClues += 1;
    } else {
      flaggedInconsistencies.push(
        `Response to "${qObj?.prompt?.slice(0, 60) || ans.questionId}..." did not match recorded hidden finder details — requires human admin inspection.`
      );
    }
  }

  const ratio = totalCheckable > 0 ? matchedClues / totalCheckable : 0;
  const consistencyScore = Math.round(
    privateAnswers.length === 0 ? 0 : Math.min(98, Math.max(15, ratio * 85 + (flaggedInconsistencies.length === 0 ? 15 : 0)))
  );

  let verificationResult = 'NEEDS_ADMIN_REVIEW';
  let aiRecommendation = '';

  if (consistencyScore >= 75 && flaggedInconsistencies.length === 0) {
    verificationResult = 'CONSISTENT';
    aiRecommendation =
      'Claimant answers align strongly with hidden finder/visual details. Recommended for Administrator approval & handover (AI never self-approves ownership).';
  } else if (consistencyScore >= 45) {
    verificationResult = 'NEEDS_ADMIN_REVIEW';
    aiRecommendation =
      'Partial overlap with recorded clues. Escalated to Administrator for manual inspection before releasing item.';
  } else {
    verificationResult = 'INCONSISTENT';
    aiRecommendation =
      'Significant mismatch or insufficient detail compared to finder evidence. Flagged for strict Administrator review.';
  }

  return {
    agentName: 'Verification & Recovery Agent',
    consistencyScore,
    verificationResult,
    flaggedInconsistencies,
    aiRecommendation,
    executionTime: Date.now() - start,
  };
};

module.exports = {
  generateVerificationQuestions,
  evaluateVerificationAnswers,
};
