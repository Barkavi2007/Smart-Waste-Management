const express = require('express');
const WasteReport = require('../models/WasteReport');
const { protect, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const RewardLedger = require('../models/RewardLedger');
const Campaign = require('../models/Campaign');
const uploadReportPhoto = require('../middleware/reportPhotoUpload');
const { uploadReportPhoto: uploadToCloudinary, deleteReportPhoto } = require('../services/reportPhoto');
const { isValidImageData, isValidImageBuffer } = require('../utils/imageValidation');

const router = express.Router();

function validateReport(body) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const area = typeof input.area === 'string' ? input.area.trim() : '';
  const landmark = typeof input.landmark === 'string' ? input.landmark.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const wasteType = input.wasteType;
  if (!area || !landmark || !description || !wasteType) return 'All report fields are required';
  if (area.length > 160 || landmark.length > 160 || description.length > 2000) return 'Report fields are too long';
  if (description.length < 10) return 'Description must be at least 10 characters';
  if (!['Household', 'Plastic', 'Construction', 'Other'].includes(wasteType)) return 'Invalid waste type';
  if (input.priority && !['Low', 'Normal', 'High'].includes(input.priority)) return 'Invalid priority';
  if (input.isAnonymous !== undefined && typeof input.isAnonymous !== 'boolean') return 'Anonymous option must be true or false';
  if (input.location && (typeof input.location !== 'object' || Array.isArray(input.location)
    || !Number.isFinite(input.location.latitude) || !Number.isFinite(input.location.longitude)
    || input.location.latitude < -90 || input.location.latitude > 90
    || input.location.longitude < -180 || input.location.longitude > 180
  )) return 'Invalid location coordinates';
  for (const field of ['photoData', 'afterPhotoData']) {
    if (input[field] && !isValidImageData(input[field])) {
      return 'Images must be valid JPEG, PNG, or WebP files smaller than 1 MB';
    }
  }
  return null;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.post('/', protect, uploadReportPhoto, async (req, res, next) => {
  let uploadedPhoto;
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const normalizedBody = { ...body };
    if (typeof normalizedBody.isAnonymous === 'string') {
      if (!['true', 'false'].includes(normalizedBody.isAnonymous)) {
        return res.status(400).json({ message: 'Anonymous option must be true or false.' });
      }
      normalizedBody.isAnonymous = normalizedBody.isAnonymous === 'true';
    }
    if (typeof normalizedBody.location === 'string') {
      try {
        normalizedBody.location = JSON.parse(normalizedBody.location);
      } catch {
        return res.status(400).json({ message: 'Invalid location coordinates.' });
      }
    }
    const error = validateReport(normalizedBody);
    if (error) return res.status(400).json({ message: error });
    if (req.file && !isValidImageBuffer(req.file.buffer)) {
      return res.status(400).json({ message: 'The uploaded file is not a valid JPG, JPEG, PNG, or WebP image.' });
    }
    const duplicate = await WasteReport.findOne({
      area: new RegExp(`^${escapeRegex(normalizedBody.area.trim())}$`, 'i'),
      landmark: new RegExp(`^${escapeRegex(normalizedBody.landmark.trim())}$`, 'i'),
      status: { $ne: 'Collected' },
      date: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    }).select('_id area landmark status date');
    if (duplicate) {
      return res.status(409).json({
        message: 'A similar report for this location was submitted recently.',
        duplicate,
      });
    }

    if (req.file) uploadedPhoto = await uploadToCloudinary(req.file.buffer);
    const report = await WasteReport.create({
      area: normalizedBody.area.trim(), landmark: normalizedBody.landmark.trim(),
      description: normalizedBody.description.trim(), wasteType: normalizedBody.wasteType,
      reportedBy: req.user._id,
      priority: normalizedBody.priority || 'Normal',
      isAnonymous: normalizedBody.isAnonymous || false,
      location: normalizedBody.location,
      photoUrl: uploadedPhoto?.secureUrl,
      photoPublicId: uploadedPhoto?.publicId,
      photoData: normalizedBody.photoData,
    });
    let rewardPointsGranted = false;
    try {
      await RewardLedger.updateOne(
        { eventKey: `report:${report._id}` },
        {
          $setOnInsert: {
            user: req.user._id,
            eventKey: `report:${report._id}`,
            kind: 'report',
            points: 15,
            description: 'Submitted a waste report',
          },
        },
        { upsert: true },
      );
      rewardPointsGranted = true;
    } catch (rewardError) {
      console.error(`Reward points could not be recorded for report ${report._id}: ${rewardError.message}`);
    }
    res.status(201).json({
      ...report.toObject(),
      rewardPointsGranted,
      ...(rewardPointsGranted ? {} : { rewardWarning: 'Report saved, but eco points could not be recorded. Please contact support.' }),
    });
  } catch (error) {
    if (uploadedPhoto?.publicId) {
      try {
        await deleteReportPhoto(uploadedPhoto.publicId);
      } catch (cleanupError) {
        console.error(`Could not clean up an unlinked report photo: ${cleanupError.message}`);
      }
    }
    next(error);
  }
});

router.get('/my', protect, async (req, res, next) => {
  try {
    const reports = await WasteReport.find({ reportedBy: req.user._id }).sort({ date: -1 }).populate('reportedBy', 'name email');
    res.json(reports);
  } catch (error) { next(error); }
});

router.get('/', protect, adminOnly, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && !['Reported', 'In Progress', 'Collected'].includes(req.query.status)) {
      return res.status(400).json({ message: 'Invalid report status filter.' });
    }
    if (req.query.status) filter.status = req.query.status;
    const reports = await WasteReport.find(filter).sort({ date: -1 }).populate('reportedBy', 'name email');
    res.json(reports);
  } catch (error) { next(error); }
});

router.get('/admin/analytics', protect, adminOnly, async (req, res, next) => {
  try {
    const [totalCitizens, totalReports, statusCounts, categoryCounts, hotspots, areaStats, verifiedReports, completedCampaigns, participation] = await Promise.all([
      User.countDocuments({ role: 'User' }),
      WasteReport.countDocuments(),
      WasteReport.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      WasteReport.aggregate([{ $group: { _id: '$wasteType', count: { $sum: 1 } } }]),
      WasteReport.aggregate([
        { $match: { status: { $ne: 'Collected' }, 'location.latitude': { $exists: true }, 'location.longitude': { $exists: true } } },
        {
          $group: {
            _id: { area: '$area', latitude: '$location.latitude', longitude: '$location.longitude' },
            count: { $sum: 1 },
            priorityRank: {
              $max: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$priority', 'High'] }, then: 3 },
                    { case: { $eq: ['$priority', 'Low'] }, then: 1 },
                  ],
                  default: 2,
                },
              },
            },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 30 },
      ]),
      WasteReport.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$area', ''] },
            total: { $sum: 1 },
            reported: { $sum: { $cond: [{ $eq: ['$status', 'Reported'] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] } },
            collected: { $sum: { $cond: [{ $eq: ['$status', 'Collected'] }, 1, 0] } },
            verified: { $sum: { $cond: ['$verified', 1, 0] } },
          },
        },
        { $sort: { total: -1, _id: 1 } },
      ]),
      WasteReport.countDocuments({ verified: true }),
      Campaign.countDocuments({ status: 'Completed' }),
      Campaign.aggregate([
        { $unwind: '$attendees' },
        { $group: { _id: '$attendees' } },
        { $count: 'total' },
      ]),
    ]);
    const counts = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count]));
    const reported = counts.Reported || 0;
    res.json({
      totalCitizens,
      totalReports,
      reported,
      pending: reported,
      inProgress: counts['In Progress'] || 0,
      collected: counts.Collected || 0,
      verifiedReports,
      completedCampaigns,
      communityParticipants: participation[0]?.total || 0,
      categories: categoryCounts.map(({ _id, count }) => ({ category: _id, count })),
      areaStats: areaStats.map(({ _id, ...stats }) => ({ area: _id, ...stats })),
      hotspots: hotspots.map(({ _id, count, priorityRank }) => ({
        area: _id.area,
        location: { latitude: _id.latitude, longitude: _id.longitude },
        count,
        priority: priorityRank === 3 ? 'High' : priorityRank === 1 ? 'Low' : 'Normal',
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/hotspots', protect, async (req, res, next) => {
  try {
    const reports = await WasteReport.find({
      status: { $ne: 'Collected' },
      'location.latitude': { $exists: true },
      'location.longitude': { $exists: true },
    }).select('area landmark wasteType priority status location date').sort({ date: -1 }).limit(100);
    res.json(reports);
  } catch (error) {
    next(error);
  }
});

router.get('/:id', protect, async (req, res, next) => {
  try {
    const report = await WasteReport.findById(req.params.id).select('+photoData +afterPhotoData').populate('reportedBy', 'name email');
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (req.user.role !== 'Admin' && !report.reportedBy._id.equals(req.user._id)) return res.status(403).json({ message: 'Access denied' });
    res.json(report);
  } catch (error) { next(error); }
});

router.put('/:id', protect, async (req, res, next) => {
  try {
    const report = await WasteReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (req.user.role !== 'Admin' && !report.reportedBy.equals(req.user._id)) return res.status(403).json({ message: 'Access denied' });
    if (req.user.role !== 'Admin' && report.status !== 'Reported') return res.status(403).json({ message: 'Only reported complaints can be edited' });
    const error = validateReport(req.body);
    if (error) return res.status(400).json({ message: error });
    report.area = req.body.area.trim();
    report.landmark = req.body.landmark.trim();
    report.description = req.body.description.trim();
    report.wasteType = req.body.wasteType;
    await report.save();
    res.json(await report.populate('reportedBy', 'name email'));
  } catch (error) { next(error); }
});

router.patch('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const status = req.body && typeof req.body.status === 'string' ? req.body.status : '';
    if (!['Reported', 'In Progress', 'Collected'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const report = await WasteReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (report.status !== status) {
      report.status = status;
      report.statusHistory.push({ status, changedBy: req.user._id });
      await report.save();
    }
    res.json(await report.populate('reportedBy', 'name email'));
  } catch (error) { next(error); }
});

router.patch('/:id/operations', protect, adminOnly, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { assignedStaff, collectionScheduledFor, verified, afterPhotoData } = body;
    if (assignedStaff !== undefined && (typeof assignedStaff !== 'string' || assignedStaff.trim().length > 80)) {
      return res.status(400).json({ message: 'Staff assignment must be 80 characters or fewer.' });
    }
    if (collectionScheduledFor !== undefined && collectionScheduledFor !== null && Number.isNaN(Date.parse(collectionScheduledFor))) {
      return res.status(400).json({ message: 'Provide a valid collection date and time.' });
    }
    if (verified !== undefined && typeof verified !== 'boolean') return res.status(400).json({ message: 'Verification must be true or false.' });
    if (afterPhotoData && !isValidImageData(afterPhotoData)) {
      return res.status(400).json({ message: 'After photo must be a JPEG, PNG, or WebP image smaller than 1 MB.' });
    }

    const report = await WasteReport.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (assignedStaff !== undefined) report.assignedStaff = assignedStaff.trim();
    if (collectionScheduledFor !== undefined) report.collectionScheduledFor = collectionScheduledFor || null;
    if (verified !== undefined) report.verified = verified;
    if (afterPhotoData !== undefined) report.afterPhotoData = afterPhotoData;
    await report.save();
    res.json(await report.populate('reportedBy', 'name email'));
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', protect, async (req, res, next) => {
  try {
    const report = await WasteReport.findById(req.params.id).select('+photoPublicId');
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (req.user.role !== 'Admin' && !report.reportedBy.equals(req.user._id)) return res.status(403).json({ message: 'Access denied' });
    if (req.user.role !== 'Admin' && report.status !== 'Reported') return res.status(403).json({ message: 'Only reported complaints can be deleted' });
    await report.deleteOne();
    if (report.photoPublicId) {
      try {
        await deleteReportPhoto(report.photoPublicId);
      } catch (cleanupError) {
        console.error(`Report ${report._id} was deleted but its Cloudinary photo could not be removed: ${cleanupError.message}`);
      }
    }
    await RewardLedger.deleteOne({ eventKey: `report:${report._id}` });
    res.json({ message: 'Report deleted successfully' });
  } catch (error) { next(error); }
});

module.exports = router;
