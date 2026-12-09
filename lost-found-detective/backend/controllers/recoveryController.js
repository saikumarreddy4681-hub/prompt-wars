const Recovery = require('../models/Recovery');
const Match = require('../models/Match');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Verification = require('../models/Verification');
const { sendNotification, notifyAdmins } = require('../services/notifications/notificationService');

exports.requestRecovery = async (req, res, next) => {
  try {
    const { matchId, notes, handoverLocation } = req.body;
    const match = await Match.findById(matchId);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });

    const lostItem = await LostItem.findById(match.lostItemId);
    const foundItem = await FoundItem.findById(match.foundItemId);

    if (req.user.role !== 'admin' && lostItem.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the lost-item reporter can request recovery.' });
    }

    let recovery = await Recovery.findOne({ matchId: match._id });
    if (recovery) {
      return res.json({ success: true, recovery, message: 'Recovery request already exists.' });
    }

    recovery = await Recovery.create({
      matchId: match._id,
      lostItemId: lostItem._id,
      foundItemId: foundItem._id,
      requestedBy: req.user._id,
      recoveryStatus: 'VERIFICATION_PENDING',
      handoverLocation: handoverLocation || foundItem.custodyStatus || 'Campus Security Desk',
      notes: notes || '',
      timeline: [
        { stage: 'REPORTED', actor: 'User', note: 'Item reported' },
        { stage: 'MATCH_FOUND', actor: 'AI Detective', note: `Score ${match.overallScore}/100` },
        { stage: 'VERIFICATION_PENDING', actor: req.user.name, note: 'Recovery requested; verification pending' },
      ],
    });

    await sendNotification({
      userId: req.user._id,
      title: 'Recovery Request Created',
      message: `Recovery tracking started for "${lostItem.itemName}". Complete ownership verification to proceed.`,
      type: 'VERIFICATION_PENDING',
      relatedMatchId: match._id,
      relatedRecoveryId: recovery._id,
    });

    await notifyAdmins({
      title: 'New Recovery Request Initiated',
      message: `${req.user.name} initiated recovery for "${lostItem.itemName}".`,
      type: 'ADMIN_REVIEW',
      relatedMatchId: match._id,
      relatedRecoveryId: recovery._id,
    });

    res.status(201).json({ success: true, recovery });
  } catch (err) {
    next(err);
  }
};

exports.updateRecoveryStatus = async (req, res, next) => {
  try {
    const { recoveryStatus, notes, handoverLocation } = req.body;
    const recovery = await Recovery.findById(req.params.id);
    if (!recovery) return res.status(404).json({ success: false, message: 'Recovery request not found.' });

    const isAdmin = req.user.role === 'admin';
    const isRequester = recovery.requestedBy.toString() === req.user._id.toString();

    // Students may only cancel their own request; only admins can approve, reject, or mark recovered
    if (!isAdmin) {
      if (isRequester && recoveryStatus === 'CANCELLED') {
        recovery.recoveryStatus = 'CANCELLED';
        recovery.notes = notes || recovery.notes;
        recovery.timeline.push({ stage: 'CANCELLED', actor: req.user.name, note: notes || 'Cancelled by requester' });
        await recovery.save();
        return res.json({ success: true, recovery });
      }
      return res.status(403).json({ success: false, message: 'Administrator approval required for recovery decisions.' });
    }

    const allowed = ['VERIFICATION_PENDING', 'ADMIN_REVIEW', 'APPROVED', 'RECOVERED', 'REJECTED', 'CANCELLED'];
    if (!allowed.includes(recoveryStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid recovery status.' });
    }

    recovery.recoveryStatus = recoveryStatus;
    recovery.approvedBy = req.user._id;
    if (handoverLocation) recovery.handoverLocation = handoverLocation;
    if (notes) recovery.notes = notes;
    if (recoveryStatus === 'RECOVERED') {
      recovery.recoveryDate = new Date();
    }

    recovery.timeline.push({
      stage: recoveryStatus,
      actor: `Admin (${req.user.name})`,
      note: notes || `Status updated to ${recoveryStatus}`,
    });
    await recovery.save();

    const lostItem = await LostItem.findById(recovery.lostItemId);
    const foundItem = await FoundItem.findById(recovery.foundItemId);
    const match = await Match.findById(recovery.matchId);
    const verification = await Verification.findOne({ matchId: recovery.matchId });

    if (recoveryStatus === 'APPROVED' || recoveryStatus === 'RECOVERED') {
      if (lostItem) {
        lostItem.status = recoveryStatus;
        await lostItem.save();
      }
      if (foundItem) {
        foundItem.status = recoveryStatus;
        await foundItem.save();
      }
      if (match) {
        match.verificationStatus = 'VERIFIED';
        await match.save();
      }
      if (verification) {
        verification.verificationResult = 'APPROVED';
        verification.status = 'ADMIN_APPROVED';
        verification.reviewedBy = req.user._id;
        verification.reviewedAt = new Date();
        verification.adminNotes = notes || verification.adminNotes;
        await verification.save();
      }

      await sendNotification({
        userId: recovery.requestedBy,
        title: recoveryStatus === 'RECOVERED' ? 'Item Marked as Recovered!' : 'Recovery Request Approved!',
        message:
          recoveryStatus === 'RECOVERED'
            ? `Your "${lostItem?.itemName || 'item'}" has been marked as RECOVERED. Thank you for using The Lost & Found Detective!`
            : `Your recovery request for "${lostItem?.itemName || 'item'}" is APPROVED! Pick up at: ${recovery.handoverLocation}.`,
        type: recoveryStatus === 'RECOVERED' ? 'ITEM_RECOVERED' : 'RECOVERY_APPROVED',
        relatedMatchId: recovery.matchId,
        relatedRecoveryId: recovery._id,
        sendEmail: true,
      });
    } else if (recoveryStatus === 'REJECTED') {
      if (match) {
        match.verificationStatus = 'REJECTED';
        await match.save();
      }
      if (verification) {
        verification.verificationResult = 'REJECTED';
        verification.status = 'ADMIN_REJECTED';
        verification.reviewedBy = req.user._id;
        verification.reviewedAt = new Date();
        verification.adminNotes = notes || verification.adminNotes;
        await verification.save();
      }
      if (lostItem) {
        lostItem.status = 'REPORTED';
        await lostItem.save();
      }
      if (foundItem) {
        foundItem.status = 'REPORTED';
        await foundItem.save();
      }

      await sendNotification({
        userId: recovery.requestedBy,
        title: 'Recovery Request Rejected',
        message: `Your claim for "${lostItem?.itemName || 'item'}" could not be verified. Reason: ${notes || 'Ownership evidence insufficient.'}`,
        type: 'RECOVERY_REJECTED',
        relatedMatchId: recovery.matchId,
        relatedRecoveryId: recovery._id,
      });
    }

    res.json({ success: true, recovery });
  } catch (err) {
    next(err);
  }
};

exports.getRecoveries = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { requestedBy: req.user._id };
    const recoveries = await Recovery.find(filter)
      .populate('lostItemId', 'itemName category imageUrl lastSeenLocation lostDate status')
      .populate('foundItemId', 'itemName category imageUrl foundLocation foundDate custodyStatus status')
      .populate('matchId', 'overallScore classification verificationStatus')
      .populate('requestedBy', 'name email role')
      .populate('approvedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json({ success: true, recoveries });
  } catch (err) {
    next(err);
  }
};
