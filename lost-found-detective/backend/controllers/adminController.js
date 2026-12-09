const User = require('../models/User');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Match = require('../models/Match');
const Verification = require('../models/Verification');
const Recovery = require('../models/Recovery');
const AgentActivity = require('../models/AgentActivity');
const { Category, MatchingConfig } = require('../models/Category');
const { DEFAULT_MATCH_WEIGHTS } = require('../config/constants');
const { sendNotification } = require('../services/notifications/notificationService');

exports.getDashboard = async (_req, res, next) => {
  try {
    const [
      totalLost,
      totalFound,
      totalMatches,
      recoveredCount,
      pendingVerifications,
      activeUsers,
      totalStudents,
      suspiciousCount,
      categoryBreakdown,
      agentStats,
      monthlyRecoveries,
    ] = await Promise.all([
      LostItem.countDocuments(),
      FoundItem.countDocuments(),
      Match.countDocuments(),
      Recovery.countDocuments({ recoveryStatus: 'RECOVERED' }),
      Verification.countDocuments({ status: { $in: ['OPEN', 'SUBMITTED', 'FLAGGED'] } }),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'student' }),
      LostItem.countDocuments({ flaggedSuspicious: true }),
      LostItem.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      AgentActivity.aggregate([
        {
          $group: {
            _id: '$agentName',
            tasks: { $sum: 1 },
            avgMs: { $avg: '$executionTime' },
          },
        },
        { $sort: { tasks: -1 } },
      ]),
      Recovery.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            recovered: {
              $sum: { $cond: [{ $eq: ['$recoveryStatus', 'RECOVERED'] }, 1, 0] },
            },
            totalRequests: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    const recoverySuccessRate = totalLost > 0 ? Math.round((recoveredCount / totalLost) * 100) : 0;

    res.json({
      success: true,
      metrics: {
        totalLost,
        totalFound,
        totalMatches,
        recoveredCount,
        pendingVerifications,
        activeUsers,
        totalStudents,
        suspiciousCount,
        recoverySuccessRate,
      },
      charts: {
        categoryBreakdown: categoryBreakdown.map((c) => ({ category: c._id, count: c.count })),
        agentStats: agentStats.map((a) => ({
          agentName: a._id,
          tasks: a.tasks,
          avgMs: Math.round(a.avgMs || 0),
        })),
        monthlyTrends: monthlyRecoveries.map((m) => ({
          label: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          recovered: m.recovered,
          requests: m.totalRequests,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getUsers = async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
};

exports.getStudents = async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 25 } = req.query;
    const filter = { role: 'student' };
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { registrationNumber: regex },
        { department: regex },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));
    const [students, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      students,
      pagination: {
        total,
        page: pageNum,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getVerifications = async (_req, res, next) => {
  try {
    const verifications = await Verification.find()
      .select('+privateAnswers +questions.expectedClue')
      .populate('claimantId', 'name email registrationNumber department')
      .populate({
        path: 'matchId',
        populate: [
          { path: 'lostItemId', select: 'itemName category lastSeenLocation lostDate status imageUrl' },
          { path: 'foundItemId', select: 'itemName category foundLocation foundDate custodyStatus status imageUrl' },
        ],
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, verifications });
  } catch (err) {
    next(err);
  }
};

exports.reviewVerification = async (req, res, next) => {
  try {
    const { decision, adminNotes } = req.body; // 'APPROVED' | 'REJECTED'
    if (!['APPROVED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'decision must be APPROVED or REJECTED.' });
    }

    const verification = await Verification.findById(req.params.id);
    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification request not found.' });
    }

    verification.verificationResult = decision;
    verification.status = decision === 'APPROVED' ? 'ADMIN_APPROVED' : 'ADMIN_REJECTED';
    verification.reviewedBy = req.user._id;
    verification.reviewedAt = new Date();
    if (adminNotes !== undefined) verification.adminNotes = String(adminNotes);
    await verification.save();

    const match = await Match.findById(verification.matchId);
    if (match) {
      match.verificationStatus = decision === 'APPROVED' ? 'VERIFIED' : 'REJECTED';
      await match.save();
    }

    let recovery = await Recovery.findOne({ matchId: verification.matchId });
    if (recovery) {
      recovery.recoveryStatus = decision === 'APPROVED' ? 'APPROVED' : 'REJECTED';
      recovery.approvedBy = req.user._id;
      recovery.notes = adminNotes || recovery.notes;
      recovery.timeline.push({
        stage: decision,
        actor: `Admin (${req.user.name})`,
        note: adminNotes || `Verification ${decision.toLowerCase()} by administrator`,
      });
      await recovery.save();
    } else if (match && decision === 'APPROVED') {
      recovery = await Recovery.create({
        matchId: match._id,
        lostItemId: match.lostItemId,
        foundItemId: match.foundItemId,
        requestedBy: verification.claimantId,
        approvedBy: req.user._id,
        recoveryStatus: 'APPROVED',
        notes: adminNotes || 'Approved by administrator',
        timeline: [
          { stage: 'APPROVED', actor: `Admin (${req.user.name})`, note: adminNotes || 'Verification approved' },
        ],
      });
    }

    await sendNotification({
      userId: verification.claimantId,
      title: decision === 'APPROVED' ? 'Ownership Verification Approved' : 'Ownership Verification Rejected',
      message:
        decision === 'APPROVED'
          ? 'An administrator approved your ownership verification! Check Recovery Tracking for handover details.'
          : `Your verification claim was rejected. ${adminNotes || 'Details did not match.'}`,
      type: decision === 'APPROVED' ? 'RECOVERY_APPROVED' : 'RECOVERY_REJECTED',
      relatedMatchId: verification.matchId,
      relatedRecoveryId: recovery?._id || null,
    });

    res.json({ success: true, verification, recovery });
  } catch (err) {
    next(err);
  }
};

exports.getLostReports = async (req, res, next) => {
  try {
    const { search = '', status = 'ALL', category = 'ALL', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (category && category !== 'ALL') filter.category = category;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ itemName: regex }, { description: regex }, { lastSeenLocation: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const [items, total] = await Promise.all([
      LostItem.find(filter)
        .select('+optionalIdentifyingDetails')
        .populate('userId', 'name email registrationNumber')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      LostItem.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items,
      pagination: { total, page: pageNum, pages: Math.max(1, Math.ceil(total / limitNum)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.getFoundReports = async (req, res, next) => {
  try {
    const { search = '', status = 'ALL', category = 'ALL', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (category && category !== 'ALL') filter.category = category;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ itemName: regex }, { description: regex }, { foundLocation: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const [items, total] = await Promise.all([
      FoundItem.find(filter)
        .select('+privateVerificationNotes')
        .populate('userId', 'name email registrationNumber')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      FoundItem.countDocuments(filter),
    ]);

    res.json({
      success: true,
      items,
      pagination: { total, page: pageNum, pages: Math.max(1, Math.ceil(total / limitNum)) },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateMatchStatus = async (req, res, next) => {
  try {
    const { verificationStatus } = req.body;
    const allowed = ['PENDING', 'QUESTIONS_GENERATED', 'ANSWERS_SUBMITTED', 'FLAGGED', 'VERIFIED', 'REJECTED'];
    if (!allowed.includes(verificationStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid verificationStatus value.' });
    }
    const match = await Match.findByIdAndUpdate(
      req.params.id,
      { verificationStatus },
      { new: true }
    );
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    res.json({ success: true, match });
  } catch (err) {
    next(err);
  }
};

exports.getRecoveriesAdmin = async (req, res, next) => {
  try {
    const { status = 'ALL' } = req.query;
    const filter = status && status !== 'ALL' ? { recoveryStatus: status } : {};
    const recoveries = await Recovery.find(filter)
      .populate('lostItemId', 'itemName category imageUrl lastSeenLocation lostDate status')
      .populate('foundItemId', 'itemName category imageUrl foundLocation foundDate custodyStatus status')
      .populate('matchId', 'overallScore classification verificationStatus')
      .populate('requestedBy', 'name email registrationNumber')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, recoveries });
  } catch (err) {
    next(err);
  }
};

exports.getAgentsActivityAdmin = async (req, res, next) => {
  try {
    const { agentName, traceId, limit = 100 } = req.query;
    const filter = {};
    if (agentName && agentName !== 'ALL') filter.agentName = agentName;
    if (traceId) filter.traceId = traceId;
    const activities = await AgentActivity.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(200, Number(limit) || 100));
    res.json({ success: true, activities });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { isActive, role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (role && ['student', 'admin'].includes(role)) user.role = role;
    await user.save();

    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

exports.getReports = async (_req, res, next) => {
  try {
    const [lostItems, foundItems] = await Promise.all([
      LostItem.find().select('+optionalIdentifyingDetails').populate('userId', 'name email').sort({ createdAt: -1 }),
      FoundItem.find().select('+privateVerificationNotes').populate('userId', 'name email').sort({ createdAt: -1 }),
    ]);

    res.json({ success: true, lostItems, foundItems });
  } catch (err) {
    next(err);
  }
};

exports.flagReport = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { flaggedSuspicious, flagReason, status } = req.body;
    const Model = type === 'found' ? FoundItem : LostItem;
    const item = await Model.findById(id);
    if (!item) return res.status(404).json({ success: false, message: 'Report not found.' });

    if (typeof flaggedSuspicious === 'boolean') item.flaggedSuspicious = flaggedSuspicious;
    if (flagReason !== undefined) item.flagReason = flagReason;
    if (status) item.status = status;
    await item.save();

    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
};

exports.getMatches = async (_req, res, next) => {
  try {
    const matches = await Match.find()
      .populate('lostItemId', 'itemName category lastSeenLocation lostDate status userId')
      .populate('foundItemId', 'itemName category foundLocation foundDate custodyStatus status userId')
      .sort({ overallScore: -1, createdAt: -1 });

    const verifications = await Verification.find()
      .select('+privateAnswers')
      .populate('claimantId', 'name email');

    const verificationMap = {};
    for (const v of verifications) {
      verificationMap[v.matchId.toString()] = v;
    }

    const enriched = matches.map((m) => ({
      ...m.toObject(),
      verification: verificationMap[m._id.toString()] || null,
    }));

    res.json({ success: true, matches: enriched });
  } catch (err) {
    next(err);
  }
};

exports.getCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required.' });
    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const category = await Category.create({ name: name.trim(), slug, description: description || '', icon: icon || 'package' });
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Category removed.' });
  } catch (err) {
    next(err);
  }
};

exports.getWeights = async (_req, res, next) => {
  try {
    const cfg = await MatchingConfig.findOne({ key: 'default' });
    res.json({
      success: true,
      config: cfg || { key: 'default', weights: DEFAULT_MATCH_WEIGHTS, minimumCandidateThreshold: 35 },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateWeights = async (req, res, next) => {
  try {
    const { weights, minimumCandidateThreshold } = req.body;
    const cfg = await MatchingConfig.findOneAndUpdate(
      { key: 'default' },
      {
        weights: weights || DEFAULT_MATCH_WEIGHTS,
        minimumCandidateThreshold: minimumCandidateThreshold ?? 35,
        updatedBy: req.user._id,
      },
      { upsert: true, new: true }
    );
    res.json({ success: true, config: cfg });
  } catch (err) {
    next(err);
  }
};
