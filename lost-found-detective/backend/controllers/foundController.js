const FoundItem = require('../models/FoundItem');
const Match = require('../models/Match');
const { resolveUploadedImageUrl } = require('../middleware/upload');
const { runOrchestratorForFoundItem } = require('../services/agents/orchestrator');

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

exports.createFoundItem = async (req, res, next) => {
  try {
    const {
      itemName,
      category,
      description,
      foundLocation,
      foundDate,
      foundTime,
      distinctiveFeatures,
      privateVerificationNotes,
      custodyStatus,
      imageUrl: bodyImageUrl,
    } = req.body;

    if (!itemName || !category || !description || !foundLocation || !foundDate) {
      return res.status(400).json({
        success: false,
        message: 'itemName, category, description, foundLocation, and foundDate are required.',
      });
    }

    const uploadedUrl = await resolveUploadedImageUrl(req.file);
    const finalImageUrl = uploadedUrl || (typeof bodyImageUrl === 'string' ? bodyImageUrl : '');

    const foundItem = await FoundItem.create({
      userId: req.user._id,
      itemName: String(itemName).trim(),
      category: String(category).trim(),
      description: String(description).trim(),
      imageUrl: finalImageUrl,
      foundLocation: String(foundLocation).trim(),
      foundDate: new Date(foundDate),
      foundTime: String(foundTime || '').trim(),
      distinctiveFeatures: parseFeatures(distinctiveFeatures),
      privateVerificationNotes: String(privateVerificationNotes || '').trim(),
      custodyStatus: custodyStatus || 'SECURITY_DESK',
      status: 'REPORTED',
    });

    const aiResult = await runOrchestratorForFoundItem(foundItem._id, 'FOUND_REPORT');
    const updatedItem = await FoundItem.findById(foundItem._id);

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

exports.getFoundItems = async (req, res, next) => {
  try {
    const { mine, category, status, search } = req.query;
    const filter = {};

    if (mine === 'true') filter.userId = req.user._id;
    if (category && category !== 'ALL') filter.category = category;
    if (status && status !== 'ALL') filter.status = status;
    if (search) {
      filter.$or = [
        { itemName: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { foundLocation: new RegExp(search, 'i') },
      ];
    }

    // Never return privateVerificationNotes in list view
    const items = await FoundItem.find(filter)
      .populate('userId', 'name role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, items });
  } catch (err) {
    next(err);
  }
};

exports.getFoundItemById = async (req, res, next) => {
  try {
    const item = await FoundItem.findById(req.params.id).populate('userId', 'name role');
    if (!item) return res.status(404).json({ success: false, message: 'Found item report not found.' });

    const isOwnerOrAdmin =
      item.userId?._id?.toString() === req.user._id.toString() || req.user.role === 'admin';

    const resultItem = isOwnerOrAdmin
      ? await FoundItem.findById(req.params.id).select('+privateVerificationNotes').populate('userId', 'name role')
      : item;

    const matches = isOwnerOrAdmin
      ? await Match.find({ foundItemId: item._id })
          .populate('lostItemId', 'itemName category lastSeenLocation lostDate status')
          .sort({ overallScore: -1 })
      : [];

    res.json({ success: true, item: resultItem, matches });
  } catch (err) {
    next(err);
  }
};

exports.updateFoundItem = async (req, res, next) => {
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Found item report not found.' });

    if (item.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to modify this report.' });
    }

    const allowed = ['itemName', 'category', 'description', 'foundLocation', 'foundDate', 'foundTime', 'custodyStatus', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        item[key] = key === 'foundDate' ? new Date(req.body[key]) : req.body[key];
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

exports.deleteFoundItem = async (req, res, next) => {
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Found item report not found.' });

    if (item.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this report.' });
    }

    await Match.deleteMany({ foundItemId: item._id });
    await item.deleteOne();
    res.json({ success: true, message: 'Found item report deleted.' });
  } catch (err) {
    next(err);
  }
};
