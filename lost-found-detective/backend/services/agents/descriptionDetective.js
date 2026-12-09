const { GoogleGenerativeAI } = require('@google/generative-ai');

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'was', 'were', 'are', 'been',
  'lost', 'found', 'item', 'near', 'around', 'about', 'into', 'inside', 'very', 'some', 'has',
  'had', 'its', 'my', 'your', 'our', 'their', 'his', 'her', 'there', 'here', 'when', 'where',
]);

const tokenize = (text = '') =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

const extractKeywordsAndDetails = async ({ itemName = '', category = '', description = '', distinctiveFeatures = [] }) => {
  const rawCombined = `${itemName} ${category} ${description} ${(distinctiveFeatures || []).join(' ')}`;
  const heuristicTokens = Array.from(new Set(tokenize(rawCombined))).slice(0, 20);

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      mode: 'fallback',
      keywords: heuristicTokens,
      distinctiveDetails: distinctiveFeatures || [],
      semanticSummary: `Extracted ${heuristicTokens.length} descriptive keywords via NLP tokenizer fallback.`,
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' });
    const prompt = `You are Agent 2 (Description Detective). Extract concise keywords and distinctive traits from this Lost & Found report.
Item: ${itemName}
Category: ${category}
Description: ${description}
Distinctive Features: ${(distinctiveFeatures || []).join(', ')}

Return ONLY valid JSON:
{
  "keywords": ["string"],
  "distinctiveDetails": ["string"],
  "semanticSummary": "one concise sentence"
}`;
    const result = await model.generateContent(prompt);
    const cleaned = result.response.text().trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      mode: 'gemini',
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.map((k) => String(k).toLowerCase()) : heuristicTokens,
      distinctiveDetails: Array.isArray(parsed.distinctiveDetails) ? parsed.distinctiveDetails : distinctiveFeatures,
      semanticSummary: parsed.semanticSummary || 'Gemini semantic extraction completed.',
    };
  } catch (err) {
    return {
      mode: 'fallback',
      keywords: heuristicTokens,
      distinctiveDetails: distinctiveFeatures || [],
      semanticSummary: `Heuristic NLP extraction (${heuristicTokens.length} keywords; Gemini unavailable: ${err.message})`,
    };
  }
};

const compareDescriptions = (itemA, itemB) => {
  const tokensA = new Set([
    ...tokenize(`${itemA.itemName} ${itemA.description} ${(itemA.distinctiveFeatures || []).join(' ')}`),
    ...(itemA.extractedKeywords || []).map((k) => k.toLowerCase()),
  ]);
  const tokensB = new Set([
    ...tokenize(`${itemB.itemName} ${itemB.description} ${(itemB.distinctiveFeatures || []).join(' ')}`),
    ...(itemB.extractedKeywords || []).map((k) => k.toLowerCase()),
  ]);

  if (tokensA.size === 0 || tokensB.size === 0) {
    return { score: 0, matchedKeywords: [], reason: 'Insufficient text tokens to compare' };
  }

  const matched = [...tokensA].filter((t) => tokensB.has(t));
  const unionSize = new Set([...tokensA, ...tokensB]).size;
  const jaccard = matched.length / unionSize;

  // Name overlap bonus
  const nameTokensA = new Set(tokenize(itemA.itemName));
  const nameTokensB = new Set(tokenize(itemB.itemName));
  const nameOverlap = [...nameTokensA].filter((t) => nameTokensB.has(t));

  // Distinctive feature overlap bonus
  const featA = (itemA.distinctiveFeatures || []).map((f) => f.toLowerCase());
  const featB = (itemB.distinctiveFeatures || []).map((f) => f.toLowerCase());
  const featOverlap = featA.filter((fa) => featB.some((fb) => fb.includes(fa) || fa.includes(fb)));

  let rawScore = jaccard * 75 + (nameOverlap.length > 0 ? 20 : 0) + Math.min(20, featOverlap.length * 10);
  if (matched.length >= 4) rawScore = Math.max(rawScore, 68);
  if (matched.length >= 6 && nameOverlap.length > 0) rawScore = Math.max(rawScore, 86);

  const score = Math.min(100, Math.round(rawScore));
  return {
    score,
    matchedKeywords: matched.slice(0, 10),
    nameOverlap,
    featOverlap,
    reason:
      matched.length > 0
        ? `Matched ${matched.length} descriptive terms (${matched.slice(0, 5).join(', ')})`
        : 'No significant keyword overlap found',
  };
};

/**
 * AGENT 2 — Description Detective
 */
const runDescriptionDetective = async ({ item, compareWith = null }) => {
  const start = Date.now();
  const extracted = await extractKeywordsAndDetails(item);
  const comparison = compareWith ? compareDescriptions(item, compareWith) : null;

  return {
    agentName: 'Description Detective',
    mode: extracted.mode,
    extracted,
    comparison,
    executionTime: Date.now() - start,
    summary: comparison
      ? `Description match ${comparison.score}/100 (${comparison.reason})`
      : extracted.semanticSummary,
  };
};

module.exports = {
  runDescriptionDetective,
  extractKeywordsAndDetails,
  compareDescriptions,
  tokenize,
};
