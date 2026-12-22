const express = require('express');
const { protect } = require('../middleware/auth');
const { createCompletion } = require('../services/aiProvider');

const router = express.Router();
router.post('/assistant', protect, async (req, res, next) => {
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (question.length < 2 || question.length > 1000) {
      return res.status(400).json({ message: 'Ask a question between 2 and 1000 characters.' });
    }
    const responseLanguages = { en: 'English', ta: 'Tamil', te: 'Telugu', hi: 'Hindi' };
    const language = req.body?.language || 'en';
    if (typeof language !== 'string' || !Object.prototype.hasOwnProperty.call(responseLanguages, language)) {
      return res.status(400).json({ message: 'Unsupported response language.' });
    }

    const answer = await createCompletion([
      {
        role: 'system',
        content: `You are Green Guide, a friendly practical environmental assistant. Give concise, safe, location-neutral guidance about household waste, recycling, composting, reporting waste, and environmental habits. Do not invent municipal pickup schedules or claim access to this user account. Ask the user to check their local authority for area-specific rules. Respond in ${responseLanguages[language]}.`,
      },
      { role: 'user', content: question },
    ], { maxTokens: 400, temperature: 0.5 });

    res.json({ answer });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
