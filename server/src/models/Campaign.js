const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  startsAt: { type: Date, required: true },
  maxParticipants: { type: Number, required: true, min: 2, max: 500, default: 50 },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Scheduled', 'Completed'], default: 'Scheduled' },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Campaign', campaignSchema);
