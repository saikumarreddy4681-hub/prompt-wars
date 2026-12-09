const mongoose = require('mongoose');

const recoverySchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    lostItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostItem',
      required: true,
    },
    foundItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    recoveryStatus: {
      type: String,
      enum: [
        'VERIFICATION_PENDING',
        'ADMIN_REVIEW',
        'APPROVED',
        'RECOVERED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'VERIFICATION_PENDING',
      index: true,
    },
    recoveryDate: {
      type: Date,
      default: null,
    },
    handoverLocation: {
      type: String,
      default: 'Campus Security & Lost-Found Desk',
    },
    notes: {
      type: String,
      default: '',
    },
    timeline: [
      {
        stage: String,
        timestamp: { type: Date, default: Date.now },
        actor: String,
        note: String,
      },
    ],
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

module.exports = mongoose.model('Recovery', recoverySchema);
