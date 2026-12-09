const mongoose = require('mongoose');

const agentActivitySchema = new mongoose.Schema(
  {
    traceId: {
      type: String,
      required: true,
      index: true,
    },
    triggerType: {
      type: String,
      enum: ['LOST_REPORT', 'FOUND_REPORT', 'MANUAL_SCAN', 'VERIFICATION_CHECK', 'DEMO_SEED'],
      default: 'MANUAL_SCAN',
    },
    relatedItemType: {
      type: String,
      enum: ['LostItem', 'FoundItem', 'Match', 'System'],
      default: 'System',
    },
    relatedItemId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    agentName: {
      type: String,
      enum: [
        'AI Orchestrator',
        'Image Detective',
        'Description Detective',
        'Location & Time Detective',
        'Matching Detective',
        'Verification & Recovery Agent',
      ],
      required: true,
      index: true,
    },
    task: {
      type: String,
      required: true,
    },
    inputSummary: {
      type: String,
      default: '',
    },
    outputSummary: {
      type: String,
      default: '',
    },
    structuredPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    mode: {
      type: String,
      enum: ['gemini', 'fallback', 'orchestrator'],
      default: 'orchestrator',
    },
    status: {
      type: String,
      enum: ['RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED'],
      default: 'COMPLETED',
    },
    executionTime: {
      type: Number, // milliseconds
      default: 0,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

agentActivitySchema.index({ createdAt: -1 });

module.exports = mongoose.model('AgentActivity', agentActivitySchema);
