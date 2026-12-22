const mongoose = require('mongoose');
const { isValidImageData } = require('../utils/imageValidation');

const wasteReportSchema = new mongoose.Schema({
  area: { type: String, required: true, trim: true },
  landmark: { type: String, required: true, trim: true },
  description: { type: String, required: true, minlength: 10, trim: true },
  wasteType: { type: String, required: true, enum: ['Household', 'Plastic', 'Construction', 'Other'] },
  status: { type: String, enum: ['Reported', 'In Progress', 'Collected'], default: 'Reported' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  priority: { type: String, enum: ['Low', 'Normal', 'High'], default: 'Normal' },
  isAnonymous: { type: Boolean, default: false },
  location: {
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
  },
  photoUrl: { type: String, trim: true, maxlength: 2048 },
  photoPublicId: { type: String, select: false },
  photoData: {
    type: String,
    select: false,
    maxlength: 1500000,
    validate: {
      validator: (value) => !value || isValidImageData(value),
      message: 'Report photo must be JPEG, PNG, or WebP data.',
    },
  },
  afterPhotoData: {
    type: String,
    select: false,
    maxlength: 1500000,
    validate: {
      validator: (value) => !value || isValidImageData(value),
      message: 'After photo must be JPEG, PNG, or WebP data.',
    },
  },
  assignedStaff: { type: String, trim: true, maxlength: 80, default: '' },
  collectionScheduledFor: { type: Date, default: null },
  verified: { type: Boolean, default: false },
  statusHistory: [{
    status: { type: String, enum: ['Reported', 'In Progress', 'Collected'], required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
  date: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('WasteReport', wasteReportSchema);
