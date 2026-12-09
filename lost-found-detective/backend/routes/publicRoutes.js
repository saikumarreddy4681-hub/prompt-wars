const express = require('express');
const router = express.Router();
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Match = require('../models/Match');
const Recovery = require('../models/Recovery');
const AgentActivity = require('../models/AgentActivity');
const { Category } = require('../models/Category');
const { CAMPUS_ZONES } = require('../config/constants');
const { getConnectionMode } = require('../config/db');

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'The Lost & Found Detective API',
    databaseMode: getConnectionMode(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
    timestamp: new Date().toISOString(),
  });
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
});

router.get('/zones', (_req, res) => {
  res.json({ success: true, zones: CAMPUS_ZONES });
});

router.get('/stats/public', async (_req, res, next) => {
  try {
    const [totalLost, totalFound, totalMatches, recoveredCount, agentExecutions] = await Promise.all([
      LostItem.countDocuments(),
      FoundItem.countDocuments(),
      Match.countDocuments(),
      Recovery.countDocuments({ recoveryStatus: 'RECOVERED' }),
      AgentActivity.countDocuments(),
    ]);
    res.json({
      success: true,
      stats: {
        totalLost,
        totalFound,
        totalMatches,
        recoveredCount,
        agentExecutions,
        recoveryRate: totalLost > 0 ? Math.round((recoveredCount / totalLost) * 100) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
