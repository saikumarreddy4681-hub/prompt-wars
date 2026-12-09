const { analyzeItemImage, computeVisualSimilarity } = require('../ai/imageAnalysisService');

/**
 * AGENT 1 — Image Detective
 * Responsibilities:
 * - Analyse uploaded photographs via Gemini Vision (or transparent metadata fallback)
 * - Identify visible item features, colors, material, shape
 * - Produce structured JSON & visual similarity scoring
 */
const runImageDetective = async ({ item, compareWith = null }) => {
  const start = Date.now();
  let analysis = item.imageAnalysis;

  if (!analysis || !analysis.analyzedAt || analysis.mode === 'none') {
    analysis = await analyzeItemImage({
      imageUrl: item.imageUrl,
      itemName: item.itemName,
      category: item.category,
      description: item.description,
      distinctiveFeatures: item.distinctiveFeatures,
    });
  }

  let comparison = null;
  if (compareWith) {
    comparison = computeVisualSimilarity(analysis, compareWith.imageAnalysis);
  }

  const executionTime = Date.now() - start;

  return {
    agentName: 'Image Detective',
    mode: analysis.mode === 'gemini' ? 'gemini' : 'fallback',
    analysis,
    comparison,
    executionTime,
    summary: comparison
      ? `Visual similarity ${comparison.score}/100 (${comparison.reasons.join('; ')})`
      : `Extracted visual profile (${analysis.mode} mode): ${analysis.primaryColor} ${analysis.detectedCategory}`,
  };
};

module.exports = { runImageDetective };
