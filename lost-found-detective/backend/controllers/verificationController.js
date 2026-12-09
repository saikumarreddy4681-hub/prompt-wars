const Match = require('../models/Match');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Verification = require('../models/Verification');
const Recovery = require('../models/Recovery');
const { generateVerificationQuestions, evaluateVerificationAnswers } = require('../services/agents/verificationAgent');
const { logActivity } = require('../services/agents/orchestrator');
const { sendNotification, notifyAdmins } = require('../services/notifications/notificationService');

exports.generateQuestions = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });

    const lostItem = await LostItem.findById(match.lostItemId).select('+optionalIdentifyingDetails');
    const foundItem = await FoundItem.findById(match.foundItemId).select('+privateVerificationNotes');

    if (!lostItem || !foundItem) {
      return res.status(404).json({ success: false, message: 'Linked lost or found report missing.' });
    }

    if (req.user.role !== 'admin' && lostItem.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the lost-item owner or an admin can initiate verification.' });
    }

    let verification = await Verification.findOne({ matchId: match._id });
    if (!verification) {
      const gen = await generateVerificationQuestions({ lostItem, foundItem });
      verification = await Verification.create({
        matchId: match._id,
        claimantId: lostItem.userId,
        questions: gen.questions,
        verificationResult: 'AWAITING_ANSWERS',
        status: 'OPEN',
      });
      match.verificationStatus = 'QUESTIONS_GENERATED';
      await match.save();

      await logActivity({
        traceId: match.agentTraceId || `trace_ver_${match._id}`,
        triggerType: 'VERIFICATION_CHECK',
        relatedItemType: 'Match',
        relatedItemId: match._id,
        agentName: 'Verification & Recovery Agent',
        task: 'Generate private ownership verification questions',
        inputSummary: `Match ${match._id} (${match.overallScore}/100)`,
        outputSummary: `Generated ${gen.questions.length} private questions`,
        mode: gen.mode === 'gemini' ? 'gemini' : 'fallback',
        status: 'COMPLETED',
        executionTime: 25,
      });
    }

    // Strip expectedClue before returning to claimant
    const safeQuestions = verification.questions.map((q) => ({
      questionId: q.questionId,
      prompt: q.prompt,
      category: q.category,
    }));

    res.json({
      success: true,
      verification: {
        _id: verification._id,
        matchId: verification.matchId,
        questions: safeQuestions,
        verificationResult: verification.verificationResult,
        status: verification.status,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.submitAnswers = async (req, res, next) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: 'Please answer all verification questions.' });
    }

    const match = await Match.findById(req.params.matchId);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });

    const lostItem = await LostItem.findById(match.lostItemId).select('+optionalIdentifyingDetails');
    const foundItem = await FoundItem.findById(match.foundItemId).select('+privateVerificationNotes');

    if (req.user.role !== 'admin' && lostItem.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the claimant can submit verification answers.' });
    }

    let verification = await Verification.findOne({ matchId: match._id }).select('+questions.expectedClue +privateAnswers');
    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification session not initialized yet.' });
    }

    const sanitizedAnswers = answers.map((a) => ({
      questionId: String(a.questionId),
      answer: String(a.answer || '').trim(),
    }));

    const evaluation = await evaluateVerificationAnswers({
      questions: verification.questions,
      privateAnswers: sanitizedAnswers,
      foundItem,
      lostItem,
    });

    verification.privateAnswers = sanitizedAnswers;
    verification.consistencyScore = evaluation.consistencyScore;
    verification.verificationResult = evaluation.verificationResult;
    verification.flaggedInconsistencies = evaluation.flaggedInconsistencies;
    verification.aiRecommendation = evaluation.aiRecommendation;
    verification.status = evaluation.verificationResult === 'INCONSISTENT' ? 'FLAGGED' : 'SUBMITTED';
    verification.submittedAt = new Date();
    await verification.save();

    match.verificationStatus =
      evaluation.verificationResult === 'INCONSISTENT' ? 'FLAGGED' : 'ANSWERS_SUBMITTED';
    await match.save();

    lostItem.status = 'ADMIN_REVIEW';
    await lostItem.save();
    foundItem.status = 'ADMIN_REVIEW';
    await foundItem.save();

    // Ensure Recovery workflow record moves to ADMIN_REVIEW
    let recovery = await Recovery.findOne({ matchId: match._id });
    if (!recovery) {
      recovery = await Recovery.create({
        matchId: match._id,
        lostItemId: lostItem._id,
        foundItemId: foundItem._id,
        requestedBy: lostItem.userId,
        recoveryStatus: 'ADMIN_REVIEW',
        handoverLocation: foundItem.custodyStatus || 'Campus Security Desk',
        notes: 'Automatically queued for Administrator review after private verification submission.',
        timeline: [
          { stage: 'REPORTED', actor: 'System', note: 'Lost & Found reports registered' },
          { stage: 'MATCH_FOUND', actor: 'Matching Detective', note: `Candidate score ${match.overallScore}/100` },
          { stage: 'VERIFICATION_PENDING', actor: 'Verification Agent', note: 'Claimant submitted private verification answers' },
          { stage: 'ADMIN_REVIEW', actor: 'Verification Agent', note: evaluation.aiRecommendation },
        ],
      });
    } else {
      recovery.recoveryStatus = 'ADMIN_REVIEW';
      recovery.timeline.push({
        stage: 'ADMIN_REVIEW',
        actor: 'Verification Agent',
        note: evaluation.aiRecommendation,
      });
      await recovery.save();
    }

    await logActivity({
      traceId: match.agentTraceId || `trace_ver_${match._id}`,
      triggerType: 'VERIFICATION_CHECK',
      relatedItemType: 'Match',
      relatedItemId: match._id,
      agentName: 'Verification & Recovery Agent',
      task: 'Evaluate private ownership answers (privacy-preserving)',
      inputSummary: `${sanitizedAnswers.length} private answers submitted by claimant`,
      outputSummary: `Consistency ${evaluation.consistencyScore}/100 (${evaluation.verificationResult}) — queued for Admin review`,
      structuredPayload: {
        consistencyScore: evaluation.consistencyScore,
        verificationResult: evaluation.verificationResult,
        flaggedCount: evaluation.flaggedInconsistencies.length,
      },
      mode: 'orchestrator',
      status: 'COMPLETED',
      executionTime: evaluation.executionTime,
    });

    await sendNotification({
      userId: lostItem.userId,
      title: 'Ownership Verification Submitted',
      message: `Your answers for "${lostItem.itemName}" are under Administrator review. You will be notified once approved.`,
      type: 'ADMIN_REVIEW',
      relatedMatchId: match._id,
      relatedRecoveryId: recovery._id,
    });

    await notifyAdmins({
      title: evaluation.verificationResult === 'INCONSISTENT' ? 'Flagged Ownership Claim Needs Review' : 'Recovery Request Needs Admin Review',
      message: `Claimant submitted verification for "${lostItem.itemName}" (Consistency: ${evaluation.consistencyScore}/100).`,
      type: 'ADMIN_REVIEW',
      relatedMatchId: match._id,
      relatedRecoveryId: recovery._id,
    });

    res.json({
      success: true,
      verification: {
        _id: verification._id,
        consistencyScore: verification.consistencyScore,
        verificationResult: verification.verificationResult,
        aiRecommendation: verification.aiRecommendation,
        flaggedInconsistencies: verification.flaggedInconsistencies,
        status: verification.status,
      },
      recovery,
    });
  } catch (err) {
    next(err);
  }
};

exports.getVerification = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.matchId)
      .populate('lostItemId', 'userId itemName category imageUrl lastSeenLocation lostDate status')
      .populate('foundItemId', 'userId itemName category imageUrl foundLocation foundDate custodyStatus status');

    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });

    const isAdmin = req.user.role === 'admin';
    const isClaimant = match.lostItemId?.userId?.toString() === req.user._id.toString();

    if (!isAdmin && !isClaimant) {
      // Security & Privacy: Finders and unrelated users NEVER see private verification answers
      return res.status(403).json({
        success: false,
        message: 'Private ownership verification details are restricted to the claimant and administrators.',
      });
    }

    const query = Verification.findOne({ matchId: match._id });
    if (isAdmin) {
      query.select('+privateAnswers +questions.expectedClue');
    }
    const verification = await query;

    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification record not found for this match.' });
    }

    res.json({ success: true, match, verification });
  } catch (err) {
    next(err);
  }
};
