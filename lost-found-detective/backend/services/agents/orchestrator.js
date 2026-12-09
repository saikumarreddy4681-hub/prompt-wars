const crypto = require('crypto');
const LostItem = require('../../models/LostItem');
const FoundItem = require('../../models/FoundItem');
const Match = require('../../models/Match');
const Verification = require('../../models/Verification');
const AgentActivity = require('../../models/AgentActivity');
const { runImageDetective } = require('./imageDetective');
const { runDescriptionDetective } = require('./descriptionDetective');
const { runLocationTimeDetective } = require('./locationTimeDetective');
const { runMatchingDetective } = require('./matchingDetective');
const { generateVerificationQuestions } = require('./verificationAgent');
const { sendNotification } = require('../notifications/notificationService');

const logActivity = async (entry) => {
  try {
    return await AgentActivity.create(entry);
  } catch (err) {
    console.warn('Failed to log agent activity:', err.message);
    return null;
  }
};

const evaluatePair = async ({ lostItem, foundItem, traceId, triggerType }) => {
  // Agent 1 visual comparison
  const imgCmp = await runImageDetective({ item: lostItem, compareWith: foundItem });
  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'Image Detective',
    task: `Compare visuals: "${lostItem.itemName}" vs "${foundItem.itemName}"`,
    inputSummary: `Lost(${lostItem.imageAnalysis?.primaryColor || 'n/a'}) vs Found(${foundItem.imageAnalysis?.primaryColor || 'n/a'})`,
    outputSummary: imgCmp.summary,
    structuredPayload: { score: imgCmp.comparison?.score, reasons: imgCmp.comparison?.reasons },
    mode: imgCmp.mode,
    status: 'COMPLETED',
    executionTime: imgCmp.executionTime,
  });

  // Agent 2 description comparison
  const descCmp = await runDescriptionDetective({ item: lostItem, compareWith: foundItem });
  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'Description Detective',
    task: `Compare descriptions: "${lostItem.itemName}" vs "${foundItem.itemName}"`,
    inputSummary: `Keywords(${(lostItem.extractedKeywords || []).length}) vs (${(foundItem.extractedKeywords || []).length})`,
    outputSummary: descCmp.summary,
    structuredPayload: descCmp.comparison,
    mode: descCmp.mode,
    status: 'COMPLETED',
    executionTime: descCmp.executionTime,
  });

  // Agent 3 location & time compatibility
  const locTime = runLocationTimeDetective({ lostItem, foundItem });
  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'Location & Time Detective',
    task: `Evaluate spatial & temporal proximity`,
    inputSummary: `${lostItem.lastSeenLocation} (${new Date(lostItem.lostDate).toISOString().slice(0, 10)}) vs ${foundItem.foundLocation} (${new Date(foundItem.foundDate).toISOString().slice(0, 10)})`,
    outputSummary: locTime.summary,
    structuredPayload: {
      locationScore: locTime.locationScore,
      dateScore: locTime.dateScore,
      locationReason: locTime.locationReason,
      dateReason: locTime.dateReason,
    },
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: locTime.executionTime,
  });

  // Agent 4 weighted match score & explanation
  const matchEval = await runMatchingDetective({
    lostItem,
    foundItem,
    imageResult: imgCmp,
    descriptionResult: descCmp,
    locationTimeResult: locTime,
  });

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'Match',
    relatedItemId: lostItem._id,
    agentName: 'Matching Detective',
    task: `Compute weighted match score`,
    inputSummary: `Img:${matchEval.scores.imageScore} Desc:${matchEval.scores.descriptionScore} Cat:${matchEval.scores.categoryScore} Loc:${matchEval.scores.locationScore} Date:${matchEval.scores.dateScore}`,
    outputSummary: matchEval.summary,
    structuredPayload: {
      overallScore: matchEval.scores.overallScore,
      classification: matchEval.classification,
      weightsUsed: matchEval.weightsUsed,
    },
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: matchEval.executionTime,
  });

  return matchEval;
};

const persistMatchAndVerification = async ({ lostItem, foundItem, matchEval, traceId, triggerType }) => {
  if (matchEval.scores.overallScore < matchEval.minimumCandidateThreshold) {
    return null;
  }

  const match = await Match.findOneAndUpdate(
    { lostItemId: lostItem._id, foundItemId: foundItem._id },
    {
      lostItemId: lostItem._id,
      foundItemId: foundItem._id,
      imageScore: matchEval.scores.imageScore,
      descriptionScore: matchEval.scores.descriptionScore,
      locationScore: matchEval.scores.locationScore,
      dateScore: matchEval.scores.dateScore,
      categoryScore: matchEval.scores.categoryScore,
      overallScore: matchEval.scores.overallScore,
      classification: matchEval.classification,
      weightsUsed: matchEval.weightsUsed,
      matchExplanation: matchEval.matchExplanation,
      agentTraceId: traceId,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // For strong/possible candidates (>= 60), generate private ownership verification & notify owner
  if (matchEval.scores.overallScore >= 60) {
    let verification = await Verification.findOne({ matchId: match._id });
    if (!verification) {
      const startV = Date.now();
      const fullFound = await FoundItem.findById(foundItem._id).select('+privateVerificationNotes');
      const generated = await generateVerificationQuestions({ lostItem, foundItem: fullFound || foundItem });

      verification = await Verification.create({
        matchId: match._id,
        claimantId: lostItem.userId,
        questions: generated.questions,
        verificationResult: 'AWAITING_ANSWERS',
        status: 'OPEN',
      });

      match.verificationStatus = 'QUESTIONS_GENERATED';
      await match.save();

      await logActivity({
        traceId,
        triggerType,
        relatedItemType: 'Match',
        relatedItemId: match._id,
        agentName: 'Verification & Recovery Agent',
        task: `Generate ${generated.questions.length} private ownership verification questions`,
        inputSummary: `Match ${match._id} (${matchEval.scores.overallScore}/100 - ${matchEval.classification})`,
        outputSummary: `Prepared ${generated.questions.length} private questions & notified lost-item owner`,
        structuredPayload: {
          questionCount: generated.questions.length,
          mode: generated.mode,
        },
        mode: generated.mode === 'gemini' ? 'gemini' : 'fallback',
        status: 'COMPLETED',
        executionTime: Date.now() - startV,
      });

      if (lostItem.status === 'REPORTED') {
        lostItem.status = 'MATCH_FOUND';
        await lostItem.save();
      }
      if (foundItem.status === 'REPORTED') {
        foundItem.status = 'MATCH_FOUND';
        await foundItem.save();
      }

      await sendNotification({
        userId: lostItem.userId,
        title: `Possible Match Detected (${matchEval.scores.overallScore}/100)`,
        message: `AI Detective found a ${matchEval.classification.toLowerCase()} for your "${lostItem.itemName}" near ${foundItem.foundLocation}. Please complete private ownership verification.`,
        type: 'MATCH_FOUND',
        relatedMatchId: match._id,
        sendEmail: true,
      });
    }
  }

  return match;
};

const runOrchestratorForLostItem = async (lostItemId, triggerType = 'LOST_REPORT') => {
  const traceId = `trace_${crypto.randomUUID().slice(0, 8)}`;
  const pipelineStart = Date.now();

  const lostItem = await LostItem.findById(lostItemId).select('+optionalIdentifyingDetails');
  if (!lostItem) throw new Error('LostItem not found');

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'AI Orchestrator',
    task: `Start multi-agent detective pipeline for lost item "${lostItem.itemName}"`,
    inputSummary: `Category: ${lostItem.category}, Location: ${lostItem.lastSeenLocation}`,
    outputSummary: 'Dispatching Agent 1 (Image) & Agent 2 (Description) before candidate scan',
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: 12,
  });

  // Step 1: Agent 1 analyzes lost item image
  const imgStep = await runImageDetective({ item: lostItem });
  lostItem.imageAnalysis = imgStep.analysis;

  // Step 2: Agent 2 extracts keywords from lost item description
  const descStep = await runDescriptionDetective({ item: lostItem });
  lostItem.extractedKeywords = descStep.extracted.keywords;
  await lostItem.save();

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'Image Detective',
    task: `Analyze lost report photo/metadata for "${lostItem.itemName}"`,
    inputSummary: lostItem.imageUrl ? 'Uploaded photo present' : 'No photo uploaded (metadata mode)',
    outputSummary: imgStep.summary,
    structuredPayload: imgStep.analysis,
    mode: imgStep.mode,
    status: 'COMPLETED',
    executionTime: imgStep.executionTime,
  });

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'Description Detective',
    task: `Extract semantic keywords for "${lostItem.itemName}"`,
    inputSummary: lostItem.description.slice(0, 120),
    outputSummary: descStep.summary,
    structuredPayload: descStep.extracted,
    mode: descStep.mode,
    status: 'COMPLETED',
    executionTime: descStep.executionTime,
  });

  // Step 3: Compare against open found items
  const candidateFoundItems = await FoundItem.find({
    status: { $nin: ['RECOVERED', 'CANCELLED', 'EXPIRED'] },
  }).limit(40);

  const matches = [];
  for (const foundItem of candidateFoundItems) {
    if (!foundItem.imageAnalysis || foundItem.imageAnalysis.mode === 'none') {
      const fImg = await runImageDetective({ item: foundItem });
      foundItem.imageAnalysis = fImg.analysis;
      await foundItem.save();
    }
    const matchEval = await evaluatePair({ lostItem, foundItem, traceId, triggerType });
    const saved = await persistMatchAndVerification({
      lostItem,
      foundItem,
      matchEval,
      traceId,
      triggerType,
    });
    if (saved) matches.push(saved);
  }

  matches.sort((a, b) => b.overallScore - a.overallScore);

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'LostItem',
    relatedItemId: lostItem._id,
    agentName: 'AI Orchestrator',
    task: `Pipeline completed for "${lostItem.itemName}"`,
    inputSummary: `Evaluated ${candidateFoundItems.length} found item candidates`,
    outputSummary: `Identified ${matches.length} candidate matches (${matches[0] ? `top score: ${matches[0].overallScore}/100` : 'no match above threshold'})`,
    structuredPayload: {
      candidatesScanned: candidateFoundItems.length,
      matchesFound: matches.length,
      topScore: matches[0]?.overallScore || 0,
    },
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: Date.now() - pipelineStart,
  });

  return { traceId, matches };
};

const runOrchestratorForFoundItem = async (foundItemId, triggerType = 'FOUND_REPORT') => {
  const traceId = `trace_${crypto.randomUUID().slice(0, 8)}`;
  const pipelineStart = Date.now();

  const foundItem = await FoundItem.findById(foundItemId).select('+privateVerificationNotes');
  if (!foundItem) throw new Error('FoundItem not found');

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'FoundItem',
    relatedItemId: foundItem._id,
    agentName: 'AI Orchestrator',
    task: `Start multi-agent detective pipeline for found item "${foundItem.itemName}"`,
    inputSummary: `Category: ${foundItem.category}, Found at: ${foundItem.foundLocation}`,
    outputSummary: 'Dispatching Agent 1 (Image) & Agent 2 (Description) to search lost reports',
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: 10,
  });

  const imgStep = await runImageDetective({ item: foundItem });
  foundItem.imageAnalysis = imgStep.analysis;

  const descStep = await runDescriptionDetective({ item: foundItem });
  foundItem.extractedKeywords = descStep.extracted.keywords;
  await foundItem.save();

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'FoundItem',
    relatedItemId: foundItem._id,
    agentName: 'Image Detective',
    task: `Analyze found report photo/metadata for "${foundItem.itemName}"`,
    inputSummary: foundItem.imageUrl ? 'Uploaded photo present' : 'No photo uploaded (metadata mode)',
    outputSummary: imgStep.summary,
    structuredPayload: imgStep.analysis,
    mode: imgStep.mode,
    status: 'COMPLETED',
    executionTime: imgStep.executionTime,
  });

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'FoundItem',
    relatedItemId: foundItem._id,
    agentName: 'Description Detective',
    task: `Extract semantic keywords for "${foundItem.itemName}"`,
    inputSummary: foundItem.description.slice(0, 120),
    outputSummary: descStep.summary,
    structuredPayload: descStep.extracted,
    mode: descStep.mode,
    status: 'COMPLETED',
    executionTime: descStep.executionTime,
  });

  const candidateLostItems = await LostItem.find({
    status: { $nin: ['RECOVERED', 'CANCELLED', 'EXPIRED'] },
  }).limit(40);

  const matches = [];
  for (const lostItem of candidateLostItems) {
    if (!lostItem.imageAnalysis || lostItem.imageAnalysis.mode === 'none') {
      const lImg = await runImageDetective({ item: lostItem });
      lostItem.imageAnalysis = lImg.analysis;
      await lostItem.save();
    }
    const matchEval = await evaluatePair({ lostItem, foundItem, traceId, triggerType });
    const saved = await persistMatchAndVerification({
      lostItem,
      foundItem,
      matchEval,
      traceId,
      triggerType,
    });
    if (saved) matches.push(saved);
  }

  matches.sort((a, b) => b.overallScore - a.overallScore);

  await logActivity({
    traceId,
    triggerType,
    relatedItemType: 'FoundItem',
    relatedItemId: foundItem._id,
    agentName: 'AI Orchestrator',
    task: `Pipeline completed for found item "${foundItem.itemName}"`,
    inputSummary: `Evaluated ${candidateLostItems.length} lost item reports`,
    outputSummary: `Identified ${matches.length} candidate matches (${matches[0] ? `top score: ${matches[0].overallScore}/100` : 'no match above threshold'})`,
    structuredPayload: {
      candidatesScanned: candidateLostItems.length,
      matchesFound: matches.length,
      topScore: matches[0]?.overallScore || 0,
    },
    mode: 'orchestrator',
    status: 'COMPLETED',
    executionTime: Date.now() - pipelineStart,
  });

  return { traceId, matches };
};

module.exports = {
  runOrchestratorForLostItem,
  runOrchestratorForFoundItem,
  evaluatePair,
  logActivity,
};
