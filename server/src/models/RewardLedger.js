const mongoose = require('mongoose');

const rewardLedgerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventKey: { type: String, required: true, unique: true },
  kind: { type: String, enum: ['challenge', 'report'], required: true },
  challengeKey: { type: String, default: '' },
  points: { type: Number, required: true, min: 1 },
  description: { type: String, required: true, maxlength: 120 },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

rewardLedgerSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('RewardLedger', rewardLedgerSchema);
