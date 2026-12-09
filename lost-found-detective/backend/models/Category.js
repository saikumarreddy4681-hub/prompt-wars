const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    icon: { type: String, default: 'package' },
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const matchingConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    weights: {
      image: { type: Number, default: 0.35, min: 0, max: 1 },
      description: { type: Number, default: 0.25, min: 0, max: 1 },
      category: { type: Number, default: 0.15, min: 0, max: 1 },
      location: { type: Number, default: 0.15, min: 0, max: 1 },
      date: { type: Number, default: 0.10, min: 0, max: 1 },
    },
    minimumCandidateThreshold: { type: Number, default: 35, min: 0, max: 100 },
    strongMatchThreshold: { type: Number, default: 85, min: 0, max: 100 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

const Category = mongoose.model('Category', categorySchema);
const MatchingConfig = mongoose.model('MatchingConfig', matchingConfigSchema);

module.exports = { Category, MatchingConfig };
