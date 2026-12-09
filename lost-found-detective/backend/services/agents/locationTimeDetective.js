const { CAMPUS_ZONES } = require('../../config/constants');
const { tokenize } = require('./descriptionDetective');

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const resolveCampusZone = (locationText = '') => {
  const lower = locationText.toLowerCase();
  const exact = CAMPUS_ZONES.find(
    (z) => lower.includes(z.name.toLowerCase()) || z.name.toLowerCase().includes(lower)
  );
  if (exact) return exact;

  // Keyword matching against zone names
  let best = null;
  let bestScore = 0;
  const locTokens = tokenize(locationText);
  for (const z of CAMPUS_ZONES) {
    const zTokens = tokenize(`${z.name} ${z.zone}`);
    const overlap = locTokens.filter((t) => zTokens.includes(t)).length;
    if (overlap > bestScore) {
      bestScore = overlap;
      best = z;
    }
  }
  return bestScore > 0 ? best : null;
};

const evaluateLocationProximity = (locA = '', locB = '') => {
  const a = locA.trim().toLowerCase();
  const b = locB.trim().toLowerCase();
  if (!a || !b) return { score: 20, reason: 'Location metadata incomplete' };

  if (a === b) {
    return { score: 100, reason: `Exact location match (${locA})` };
  }
  if (a.includes(b) || b.includes(a)) {
    return { score: 92, reason: `Same building or immediate vicinity ("${locA}" / "${locB}")` };
  }

  const tokensA = new Set(tokenize(a));
  const tokensB = new Set(tokenize(b));
  const shared = [...tokensA].filter((t) => tokensB.has(t));

  const zoneA = resolveCampusZone(locA);
  const zoneB = resolveCampusZone(locB);

  if (zoneA && zoneB) {
    const distKm = haversineKm(zoneA.lat, zoneA.lng, zoneB.lat, zoneB.lng);
    if (zoneA.zone === zoneB.zone || distKm <= 0.15) {
      return {
        score: 88,
        distanceMeters: Math.round(distKm * 1000),
        reason: `Nearby locations in ${zoneA.zone} (~${Math.round(distKm * 1000)}m apart)`,
      };
    }
    if (distKm <= 0.5) {
      return {
        score: 68,
        distanceMeters: Math.round(distKm * 1000),
        reason: `Walkable campus proximity (~${Math.round(distKm * 1000)}m between ${zoneA.name} & ${zoneB.name})`,
      };
    }
    if (distKm <= 1.2) {
      return {
        score: 45,
        distanceMeters: Math.round(distKm * 1000),
        reason: `Different campus zones (~${Math.round(distKm * 1000)}m apart)`,
      };
    }
  }

  if (shared.length > 0) {
    return {
      score: Math.min(80, 50 + shared.length * 15),
      reason: `Shared location cues (${shared.join(', ')})`,
    };
  }

  return { score: 25, reason: `Distinct locations ("${locA}" vs "${locB}")` };
};

const evaluateTemporalCompatibility = (lostDate, foundDate) => {
  if (!lostDate || !foundDate) {
    return { score: 50, reason: 'Incomplete date metadata' };
  }
  const lostMs = new Date(lostDate).getTime();
  const foundMs = new Date(foundDate).getTime();
  const diffDays = (foundMs - lostMs) / (1000 * 60 * 60 * 24);

  // Found slightly before lost (e.g. timezone/clock or approximate report) vs found after lost
  if (diffDays < -2) {
    return {
      score: 15,
      diffDays: Math.round(diffDays * 10) / 10,
      reason: `Found ${Math.abs(Math.round(diffDays))} days before reported lost date (unlikely timeline)`,
    };
  }
  if (diffDays >= -1 && diffDays <= 1) {
    return {
      score: 98,
      diffDays: Math.round(diffDays * 10) / 10,
      reason: 'Same day / within 24 hours of reported loss',
    };
  }
  if (diffDays <= 3) {
    return {
      score: 88,
      diffDays: Math.round(diffDays * 10) / 10,
      reason: `Found within ${Math.ceil(diffDays)} days of loss`,
    };
  }
  if (diffDays <= 7) {
    return {
      score: 72,
      diffDays: Math.round(diffDays * 10) / 10,
      reason: `Found within 1 week (${Math.ceil(diffDays)} days after loss)`,
    };
  }
  if (diffDays <= 30) {
    return {
      score: 50,
      diffDays: Math.round(diffDays * 10) / 10,
      reason: `Found ${Math.ceil(diffDays)} days after reported loss`,
    };
  }
  return {
    score: 25,
    diffDays: Math.round(diffDays * 10) / 10,
    reason: `Large time gap (${Math.ceil(diffDays)} days)`,
  };
};

/**
 * AGENT 3 — Location & Time Detective
 */
const runLocationTimeDetective = ({ lostItem, foundItem }) => {
  const start = Date.now();
  const locationEval = evaluateLocationProximity(lostItem.lastSeenLocation, foundItem.foundLocation);
  const dateEval = evaluateTemporalCompatibility(lostItem.lostDate, foundItem.foundDate);

  return {
    agentName: 'Location & Time Detective',
    mode: 'orchestrator',
    locationScore: locationEval.score,
    dateScore: dateEval.score,
    locationReason: locationEval.reason,
    dateReason: dateEval.reason,
    executionTime: Date.now() - start,
    summary: `Location ${locationEval.score}/100 (${locationEval.reason}) | Time ${dateEval.score}/100 (${dateEval.reason})`,
  };
};

module.exports = {
  runLocationTimeDetective,
  evaluateLocationProximity,
  evaluateTemporalCompatibility,
};
