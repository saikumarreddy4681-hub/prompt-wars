const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
  {
    lostItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostItem',
      required: true,
      index: true,
    },
    foundItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: true,
      index: true,
    },
    imageScore: { type: Number, min: 0, max: 100, default: 0 },
    descriptionScore: { type: Number, min: 0, max: 100, default: 0 },
    locationScore: { type: Number, min: 0, max: 100, default: 0 },
    dateScore: { type: Number, min: 0, max: 100, default: 0 },
    categoryScore: { type: Number, min: 0, max: 100, default: 0 },
    overallScore: { type: Number, min: 0, max: 100, required: true, index: true },
    classification: {
      type: String,
      enum: ['Strong potential match', 'Possible match', 'Weak match', 'Low priority'],
      required: true,
    },
    weightsUsed: {
      image: { type: Number, default: 0.35 },
      description: { type: Number, default: 0.25 },
      category: { type: Number, default: 0.15 },
      location: { type: Number, default: 0.15 },
      date: { type: Number, default: 0.10 },
    },
    matchExplanation: {
      summary: { type: String, required: true },
      factors: [{ type: String }],
      cautionNote: {
        type: String,
        default: 'Candidate similarity score only — ownership must be verified independently.',
      },
    },
    verificationStatus: {
      type: String,
      enum: [
        'PENDING',
        'QUESTIONS_GENERATED',
        'ANSWERS_SUBMITTED',
        'FLAGGED',
        'VERIFIED',
        'REJECTED',
      ],
      default: 'PENDING',
      index: true,
    },
    agentTraceId: {
      type: String,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

matchSchema.index({ lostItemId: 1, foundItemId: 1 }, { unique: true });

module.exports = mongoose.model('Match', matchSchema);
