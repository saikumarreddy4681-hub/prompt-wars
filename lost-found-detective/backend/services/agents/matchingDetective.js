const { DEFAULT_MATCH_WEIGHTS, classifyMatchScore } = require('../../config/constants');
const { MatchingConfig } = require('../../models/Category');

const computeCategoryScore = (catA = '', catB = '') => {
  const a = catA.trim().toLowerCase();
  const b = catB.trim().toLowerCase();
  if (!a || !b) return { score: 40, reason: 'Category missing on one report' };
  if (a === b) return { score: 100, reason: `Exact category match (${catA})` };
  if (a.includes(b) || b.includes(a)) return { score: 80, reason: `Related categories (${catA} / ${catB})` };

  // Check overlapping words
  const wordsA = a.split(/[\s&/-]+/).filter((w) => w.length > 2);
  const wordsB = b.split(/[\s&/-]+/).filter((w) => w.length > 2);
  const overlap = wordsA.filter((w) => wordsB.includes(w));
  if (overlap.length > 0) return { score: 65, reason: `Overlapping category group (${overlap.join(', ')})` };

  return { score: 15, reason: `Different categories (${catA} vs ${catB})` };
};

const getActiveWeights = async () => {
  const cfg = await MatchingConfig.findOne({ key: 'default' }).lean();
  if (!cfg || !cfg.weights) {
    return { weights: DEFAULT_MATCH_WEIGHTS, minimumCandidateThreshold: 35 };
  }
  const w = cfg.weights;
  const total = (w.image || 0) + (w.description || 0) + (w.category || 0) + (w.location || 0) + (w.date || 0);
  if (total <= 0) {
    return { weights: DEFAULT_MATCH_WEIGHTS, minimumCandidateThreshold: cfg.minimumCandidateThreshold ?? 35 };
  }
  return {
    weights: {
      image: w.image / total,
      description: w.description / total,
      category: w.category / total,
      location: w.location / total,
      date: w.date / total,
    },
    minimumCandidateThreshold: cfg.minimumCandidateThreshold ?? 35,
  };
};

/**
 * AGENT 4 — Matching Detective
 * Collects outputs from Agents 1, 2, and 3, computes weighted overall score (0-100),
 * classifies match confidence, and builds transparent human-readable explanations.
 */
const runMatchingDetective = async ({
  lostItem,
  foundItem,
  imageResult,
  descriptionResult,
  locationTimeResult,
}) => {
  const start = Date.now();
  const { weights, minimumCandidateThreshold } = await getActiveWeights();

  const imageScore = imageResult?.comparison?.score ?? 0;
  const descriptionScore = descriptionResult?.comparison?.score ?? 0;
  const locationScore = locationTimeResult?.locationScore ?? 0;
  const dateScore = locationTimeResult?.dateScore ?? 0;
  const catEval = computeCategoryScore(lostItem.category, foundItem.category);
  const categoryScore = catEval.score;

  // If neither item has an image, re-normalize slightly toward description/category so text-only reports still score fairly while noting image absence
  const hasBothImages = Boolean(lostItem.imageUrl && foundItem.imageUrl);
  let effectiveWeights = { ...weights };
  if (!hasBothImages) {
    const redistributed = weights.image * 0.5;
    effectiveWeights = {
      image: weights.image * 0.5,
      description: weights.description + redistributed * 0.55,
      category: weights.category + redistributed * 0.2,
      location: weights.location + redistributed * 0.15,
      date: weights.date + redistributed * 0.1,
    };
  }

  const overallScore = Math.min(
    100,
    Math.round(
      imageScore * effectiveWeights.image +
        descriptionScore * effectiveWeights.description +
        categoryScore * effectiveWeights.category +
        locationScore * effectiveWeights.location +
        dateScore * effectiveWeights.date
    )
  );

  const classification = classifyMatchScore(overallScore);

  const factors = [
    catEval.reason,
    ...(imageResult?.comparison?.reasons || ['No visual comparison available']),
    descriptionResult?.comparison?.reason || 'Description comparison completed',
    locationTimeResult?.locationReason || 'Location evaluated',
    locationTimeResult?.dateReason || 'Timeline evaluated',
  ];

  const summary = `Overall score ${overallScore}/100 (${classification}). Key signals: ${factors.slice(0, 3).join('; ')}.`;

  return {
    agentName: 'Matching Detective',
    mode: 'orchestrator',
    scores: {
      imageScore,
      descriptionScore,
      categoryScore,
      locationScore,
      dateScore,
      overallScore,
    },
    classification,
    weightsUsed: effectiveWeights,
    minimumCandidateThreshold,
    matchExplanation: {
      summary,
      factors,
      cautionNote:
        'This score represents candidate similarity across visual, text, spatial, and temporal signals — it does not prove ownership.',
    },
    executionTime: Date.now() - start,
    summary,
  };
};

module.exports = {
  runMatchingDetective,
  computeCategoryScore,
  getActiveWeights,
};
