const express = require('express');
const Campaign = require('../models/Campaign');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/admin', protect, adminOnly, async (req, res, next) => {
  try {
    const campaigns = await Campaign.find().sort({ startsAt: -1 }).populate('attendees', 'name');
    res.json(campaigns.map((campaign) => ({
      ...campaign.toObject(),
      status: campaign.status || 'Scheduled',
    })));
  } catch (error) {
    next(error);
  }
});

router.get('/', protect, async (req, res, next) => {
  try {
    const campaigns = await Campaign.find({ startsAt: { $gte: new Date() } })
      .sort({ startsAt: 1 })
      .populate('attendees', 'name');
    res.json(campaigns.map((campaign) => ({
      ...campaign.toObject(),
      status: campaign.status || 'Scheduled',
      joined: campaign.attendees.some((person) => person._id.equals(req.user._id)),
    })));
  } catch (error) {
    next(error);
  }
});

router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { title, description, location, startsAt, maxParticipants } = body;
    if (![title, description, location, startsAt].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ message: 'Title, description, location, and start time are required.' });
    }
    if (Number.isNaN(Date.parse(startsAt)) || Date.parse(startsAt) <= Date.now()) {
      return res.status(400).json({ message: 'Campaign start time must be in the future.' });
    }
    const capacity = Number(maxParticipants ?? 50);
    if (!Number.isInteger(capacity) || capacity < 2 || capacity > 500) {
      return res.status(400).json({ message: 'Participant limit must be between 2 and 500.' });
    }
    const campaign = await Campaign.create({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startsAt: new Date(startsAt),
      maxParticipants: capacity,
      createdBy: req.user._id,
    });
    res.status(201).json(campaign);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/join', protect, async (req, res, next) => {
  try {
    const campaign = await Campaign.findOneAndUpdate(
      {
        _id: req.params.id,
        startsAt: { $gt: new Date() },
        attendees: { $ne: req.user._id },
        $expr: { $lt: [{ $size: '$attendees' }, '$maxParticipants'] },
      },
      { $addToSet: { attendees: req.user._id } },
      { returnDocument: 'after' },
    ).populate('attendees', 'name');
    if (!campaign) {
      const exists = await Campaign.exists({ _id: req.params.id });
      if (!exists) return res.status(404).json({ message: 'Campaign not found.' });
      return res.status(409).json({ message: 'This campaign is full, has started, or you already joined.' });
    }
    res.json({ message: 'You joined the cleanup campaign.', joined: true, participants: campaign.attendees.length });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/complete', protect, adminOnly, async (req, res, next) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found.' });
    if (campaign.startsAt > new Date()) {
      return res.status(400).json({ message: 'A campaign cannot be completed before it starts.' });
    }
    if (campaign.status !== 'Completed') {
      campaign.status = 'Completed';
      campaign.completedAt = new Date();
      await campaign.save();
    }
    res.json(campaign);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const campaign = await Campaign.findByIdAndDelete(req.params.id);
    if (!campaign) return res.status(404).json({ message: 'Campaign not found.' });
    res.json({ message: 'Campaign cancelled.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
