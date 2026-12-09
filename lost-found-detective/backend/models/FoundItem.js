const mongoose = require('mongoose');

const foundImageAnalysisSchema = new mongoose.Schema(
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

const foundItemSchema = new mongoose.Schema(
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
      type: foundImageAnalysisSchema,
      default: () => ({}),
    },
    foundLocation: {
      type: String,
      required: [true, 'Found location is required'],
      trim: true,
      index: true,
    },
    foundDate: {
      type: Date,
      required: [true, 'Found date is required'],
      index: true,
    },
    foundTime: {
      type: String,
      default: '',
      trim: true,
    },
    distinctiveFeatures: {
      type: [String],
      default: [],
    },
    // Private finder-only verification clues (hidden from public match preview)
    privateVerificationNotes: {
      type: String,
      default: '',
      select: false,
    },
    extractedKeywords: {
      type: [String],
      default: [],
    },
    custodyStatus: {
      type: String,
      enum: ['WITH_FINDER', 'SECURITY_DESK', 'LIBRARY_DESK', 'STUDENT_CENTER', 'ADMIN_OFFICE'],
      default: 'SECURITY_DESK',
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
        'UNCLAIMED',
        'EXPIRED',
        'CANCELLED',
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

foundItemSchema.index({ category: 1, status: 1, foundDate: -1 });
foundItemSchema.index({ itemName: 'text', description: 'text', foundLocation: 'text' });

module.exports = mongoose.model('FoundItem', foundItemSchema);
