const Match = require('../models/Match');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const AgentActivity = require('../models/AgentActivity');
const { resolveUploadedImageUrl } = require('../middleware/upload');
const { analyzeItemImage } = require('../services/ai/imageAnalysisService');
const { runOrchestratorForLostItem, runOrchestratorForFoundItem } = require('../services/agents/orchestrator');

exports.analyzeImage = async (req, res, next) => {
  try {
    const uploadedUrl = await resolveUploadedImageUrl(req.file);
    const imageUrl = uploadedUrl || req.body.imageUrl || '';
    const { itemName, category, description, distinctiveFeatures } = req.body;

    const analysis = await analyzeItemImage({
      imageUrl,
      itemName: itemName || '',
      category: category || '',
      description: description || '',
      distinctiveFeatures: Array.isArray(distinctiveFeatures) ? distinctiveFeatures : [],
    });

    res.json({
      success: true,
      imageUrl,
      analysis,
    });
  } catch (err) {
    next(err);
  }
};

exports.findMatches = async (req, res, next) => {
  try {
    const { itemId, itemType } = req.body;

    if (itemId && itemType === 'lost') {
      const result = await runOrchestratorForLostItem(itemId, 'MANUAL_SCAN');
      return res.json({ success: true, ...result });
    }
    if (itemId && itemType === 'found') {
      const result = await runOrchestratorForFoundItem(itemId, 'MANUAL_SCAN');
      return res.json({ success: true, ...result });
    }

    // Full scan across open lost items for the user (or all if admin)
    const filter = req.user.role === 'admin' ? { status: { $nin: ['RECOVERED', 'CANCELLED'] } } : { userId: req.user._id };
    const lostItems = await LostItem.find(filter).limit(10);
    const allMatches = [];
    let lastTraceId = null;

    for (const lost of lostItems) {
      const r = await runOrchestratorForLostItem(lost._id, 'MANUAL_SCAN');
      lastTraceId = r.traceId;
      allMatches.push(...r.matches);
    }

    res.json({
      success: true,
      traceId: lastTraceId,
      matchesFound: allMatches.length,
      matches: allMatches,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMatches = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role !== 'admin') {
      const myLost = await LostItem.find({ userId: req.user._id }).select('_id');
      const myFound = await FoundItem.find({ userId: req.user._id }).select('_id');
      const myLostIds = myLost.map((i) => i._id);
      const myFoundIds = myFound.map((i) => i._id);
      query = {
        $or: [{ lostItemId: { $in: myLostIds } }, { foundItemId: { $in: myFoundIds } }],
      };
    }

    const matches = await Match.find(query)
      .populate('lostItemId', 'userId itemName category description imageUrl lastSeenLocation lostDate status imageAnalysis distinctiveFeatures')
      .populate('foundItemId', 'userId itemName category description imageUrl foundLocation foundDate custodyStatus status imageAnalysis')
      .sort({ overallScore: -1, createdAt: -1 })
      .limit(100);

    res.json({ success: true, matches });
  } catch (err) {
    next(err);
  }
};

exports.getMatchById = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('lostItemId', 'userId itemName category description imageUrl lastSeenLocation lostDate status imageAnalysis distinctiveFeatures')
      .populate('foundItemId', 'userId itemName category description imageUrl foundLocation foundDate custodyStatus status imageAnalysis');

    if (!match) {
      return res.status(404).json({ success: false, message: 'Match record not found.' });
    }

    const lostOwner = match.lostItemId?.userId?.toString();
    const foundOwner = match.foundItemId?.userId?.toString();
    const me = req.user._id.toString();

    if (req.user.role !== 'admin' && lostOwner !== me && foundOwner !== me) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this match.' });
    }

    const activities = match.agentTraceId
      ? await AgentActivity.find({ traceId: match.agentTraceId }).sort({ createdAt: 1 })
      : [];

    res.json({ success: true, match, activities });
  } catch (err) {
    next(err);
  }
};

exports.getAgentActivity = async (req, res, next) => {
  try {
    const { agentName, traceId, limit = 80 } = req.query;
    const filter = {};
    if (agentName && agentName !== 'ALL') filter.agentName = agentName;
    if (traceId) filter.traceId = traceId;

    const activities = await AgentActivity.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(200, Number(limit) || 80));

    const summaryStats = await AgentActivity.aggregate([
      {
        $group: {
          _id: '$agentName',
          totalTasks: { $sum: 1 },
          avgExecutionTime: { $avg: '$executionTime' },
          geminiCount: { $sum: { $cond: [{ $eq: ['$mode', 'gemini'] }, 1, 0] } },
        },
      },
    ]);

    res.json({ success: true, activities, summaryStats });
  } catch (err) {
    next(err);
  }
};
