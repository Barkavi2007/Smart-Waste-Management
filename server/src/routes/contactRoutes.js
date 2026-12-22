const express = require('express');
const ContactMessage = require('../models/ContactMessage');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All contact fields are required.' });
    }
    if (name.length < 2 || name.length > 80 || subject.length < 3 || subject.length > 120 || message.length < 10 || message.length > 3000) {
      return res.status(400).json({ message: 'Contact fields do not meet the length requirements.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
      return res.status(400).json({ message: 'Enter a valid contact email address.' });
    }

    const contactMessage = await ContactMessage.create({ name, email, subject, message });
    res.status(201).json({ id: contactMessage._id, status: contactMessage.status });
  } catch (error) {
    next(error);
  }
});

router.get('/admin', protect, adminOnly, async (req, res, next) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
    res.json(messages);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/status', protect, adminOnly, async (req, res, next) => {
  try {
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    if (!['New', 'In Progress', 'Resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid contact message status.' });
    }
    const message = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!message) return res.status(404).json({ message: 'Contact message not found.' });
    res.json(message);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
