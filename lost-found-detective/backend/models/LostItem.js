const mongoose = require('mongoose');

const imageAnalysisSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['gemini', 'fallback', 'none'], default: 'none' },
    detectedCategory: { type: String, default: '' },
    primaryColor: { type: String, default: '' },
    secondaryColors: [{ type: String }],
    shapeAndForm: { type: String, default: '' },
    materialGuess: { type: String, default: '' },
    brandOrText: { type: String, default: '' },
    distinctiveVisualFeatures: [{ type: String }],
    visualSummary: { type: String, default: '' },
    tags: [{ type: String }],
    confidence: { type: Number, min: 0, max: 1, default: 0 },
    disclaimer: {
      type: String,
      default: 'Visual analysis assists candidate matching only and does not prove ownership.',
    },
    analyzedAt: { type: Date },
  },
  { _id: false }
);

const lostItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 2000,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    imageAnalysis: {
      type: imageAnalysisSchema,
      default: () => ({}),
    },
    lastSeenLocation: {
      type: String,
      required: [true, 'Last-seen location is required'],
      trim: true,
      index: true,
    },
    lostDate: {
      type: Date,
      required: [true, 'Lost date is required'],
      index: true,
    },
    lostTime: {
      type: String,
      default: '',
      trim: true,
    },
    distinctiveFeatures: {
      type: [String],
      default: [],
    },
    // Private identifying details never returned to public listings
    optionalIdentifyingDetails: {
      type: String,
      default: '',
      select: false,
    },
    extractedKeywords: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: [
        'REPORTED',
        'MATCH_FOUND',
        'VERIFICATION_PENDING',
        'ADMIN_REVIEW',
        'APPROVED',
        'RECOVERED',
        'REJECTED',
        'CANCELLED',
        'EXPIRED',
      ],
      default: 'REPORTED',
      index: true,
    },
    flaggedSuspicious: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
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

lostItemSchema.index({ category: 1, status: 1, lostDate: -1 });
lostItemSchema.index({ itemName: 'text', description: 'text', lastSeenLocation: 'text' });

module.exports = mongoose.model('LostItem', lostItemSchema);
