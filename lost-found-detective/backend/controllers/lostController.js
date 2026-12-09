const LostItem = require('../models/LostItem');
const Match = require('../models/Match');
const { resolveUploadedImageUrl } = require('../middleware/upload');
const { runOrchestratorForLostItem } = require('../services/agents/orchestrator');

const parseFeatures = (raw) => {
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean);
    } catch {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
};

exports.createLostItem = async (req, res, next) => {
  try {
    const {
      itemName,
      category,
      description,
      lastSeenLocation,
      lostDate,
      lostTime,
      distinctiveFeatures,
      optionalIdentifyingDetails,
      imageUrl: bodyImageUrl,
    } = req.body;

    if (!itemName || !category || !description || !lastSeenLocation || !lostDate) {
      return res.status(400).json({
        success: false,
        message: 'itemName, category, description, lastSeenLocation, and lostDate are required.',
      });
    }

    const uploadedUrl = await resolveUploadedImageUrl(req.file);
    const finalImageUrl = uploadedUrl || (typeof bodyImageUrl === 'string' ? bodyImageUrl : '');

    const lostItem = await LostItem.create({
      userId: req.user._id,
      itemName: String(itemName).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      imageUrl: finalImageUrl,
      lastSeenLocation: String(lastSeenLocation).trim(),
      lostDate: new Date(lostDate),
      lostTime: String(lostTime || '').trim(),
      distinctiveFeatures: parseFeatures(distinctiveFeatures),
      optionalIdentifyingDetails: String(optionalIdentifyingDetails || '').trim(),
      status: 'REPORTED',
    });

    // Trigger multi-agent AI Detective workflow
    const aiResult = await runOrchestratorForLostItem(lostItem._id, 'LOST_REPORT');
    const updatedItem = await LostItem.findById(lostItem._id);

    res.status(201).json({
      success: true,
      item: updatedItem,
      aiWorkflow: {
        traceId: aiResult.traceId,
        matchesFound: aiResult.matches.length,
        topMatchScore: aiResult.matches[0]?.overallScore || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getLostItems = async (req, res, next) => {
  try {
    const { mine, category, status, search } = req.query;
    const filter = {};

    if (mine === 'true') {
      filter.userId = req.user._id;
    } else if (req.user.role !== 'admin') {
      // Non-admin users only see their own lost reports in detail or non-sensitive public board items
      filter.$or = [{ userId: req.user._id }, { status: { $in: ['REPORTED', 'MATCH_FOUND'] } }];
    }

    if (category && category !== 'ALL') filter.category = category;
    if (status && status !== 'ALL') filter.status = status;
    if (search) {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { itemName: new RegExp(search, 'i') },
            { description: new RegExp(search, 'i') },
            { lastSeenLocation: new RegExp(search, 'i') },
          ],
        },
      ];
    }

    const items = await LostItem.find(filter)
      .populate('userId', 'name role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, items });
  } catch (err) {
    next(err);
  }
};

exports.getLostItemById = async (req, res, next) => {
  try {
    const isOwnerOrAdminQuery = req.user.role === 'admin';
    const item = await LostItem.findById(req.params.id)
      .select(isOwnerOrAdminQuery ? '+optionalIdentifyingDetails' : '')
      .populate('userId', 'name role');

    if (!item) {
      return res.status(404).json({ success: false, message: 'Lost item report not found.' });
    }

    const isOwner = item.userId?._id?.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      // Never expose private details to unrelated users
      const sanitized = item.toObject();
      delete sanitized.optionalIdentifyingDetails;
      return res.json({ success: true, item: sanitized, matches: [] });
    }

    const fullItem = isOwner
      ? await LostItem.findById(req.params.id).select('+optionalIdentifyingDetails').populate('userId', 'name role')
      : item;

    const matches = await Match.find({ lostItemId: item._id })
      .populate('foundItemId', 'itemName category description imageUrl foundLocation foundDate custodyStatus status imageAnalysis')
      .sort({ overallScore: -1 });

    res.json({ success: true, item: fullItem, matches });
  } catch (err) {
    next(err);
  }
};

exports.updateLostItem = async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Lost item report not found.' });

    if (item.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this report.' });
    }

    const allowed = ['itemName', 'category', 'description', 'lastSeenLocation', 'lostDate', 'lostTime', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        item[key] = key === 'lostDate' ? new Date(req.body[key]) : req.body[key];
      }
    }
    if (req.body.distinctiveFeatures !== undefined) {
      item.distinctiveFeatures = parseFeatures(req.body.distinctiveFeatures);
    }

    await item.save();
    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
};

exports.deleteLostItem = async (req, res, next) => {
  try {
    const item = await LostItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Lost item report not found.' });

    if (item.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this report.' });
    }

    await Match.deleteMany({ lostItemId: item._id });
    await item.deleteOne();
    res.json({ success: true, message: 'Lost item report deleted.' });
  } catch (err) {
    next(err);
  }
};
