const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    prompt: { type: String, required: true },
    category: { type: String, default: 'distinctive_feature' },
    // Expected clue from finder/AI is stored privately and never leaked to claimants
    expectedClue: { type: String, default: '', select: false },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { _id: false }
);

const verificationSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      unique: true,
      index: true,
    },
    claimantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    questions: [questionSchema],
    // Strictly private answers: only claimant (on submission) and admin reviewer can access
    privateAnswers: {
      type: [answerSchema],
      default: [],
      select: false,
    },
    verificationResult: {
      type: String,
      enum: [
        'PENDING_QUESTIONS',
        'AWAITING_ANSWERS',
        'CONSISTENT',
        'NEEDS_ADMIN_REVIEW',
        'INCONSISTENT',
        'APPROVED',
        'REJECTED',
      ],
      default: 'AWAITING_ANSWERS',
      index: true,
    },
    consistencyScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    aiRecommendation: {
      type: String,
      default: 'Awaiting claimant answers for Verification Agent assessment.',
    },
    flaggedInconsistencies: [{ type: String }],
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    adminNotes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['OPEN', 'SUBMITTED', 'FLAGGED', 'ADMIN_APPROVED', 'ADMIN_REJECTED'],
      default: 'OPEN',
      index: true,
    },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

module.exports = mongoose.model('Verification', verificationSchema);
