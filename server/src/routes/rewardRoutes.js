const express = require('express');
const RewardLedger = require('../models/RewardLedger');
const { protect } = require('../middleware/auth');

const router = express.Router();
const challenges = [
  { key: 'sort-right', title: 'Sort it right', description: 'Separate one recyclable material from general waste.', points: 10 },
  { key: 'reusable-choice', title: 'Reusable choice', description: 'Choose a reusable bag, cup, or container today.', points: 10 },
  { key: 'share-knowledge', title: 'Share the good', description: 'Share one useful waste-sorting tip with someone.', points: 10 },
];

function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

router.get('/summary', protect, async (req, res, next) => {
  try {
    const today = dayKey();
    const startOfDay = new Date(`${today}T00:00:00.000Z`);
    const [ledger, total, todayClaims, challengeCompletions] = await Promise.all([
      RewardLedger.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20).lean(),
      RewardLedger.aggregate([
        { $match: { user: req.user._id } },
        { $group: { _id: null, points: { $sum: '$points' }, reports: { $sum: { $cond: [{ $eq: ['$kind', 'report'] }, 1, 0] } } } },
      ]),
      RewardLedger.find({ user: req.user._id, kind: 'challenge', createdAt: { $gte: startOfDay } }).select('challengeKey').lean(),
      RewardLedger.countDocuments({ user: req.user._id, kind: 'challenge' }),
    ]);
    const points = total[0]?.points || 0;
    const claims = new Set(todayClaims.map((entry) => entry.challengeKey));
    const badges = [
      ...(total[0]?.reports >= 1 ? ['First report'] : []),
      ...(total[0]?.reports >= 5 ? ['Neighbourhood helper'] : []),
      ...(points >= 100 ? ['Green champion'] : []),
    ];
    res.json({
      points,
      reportPoints: (total[0]?.reports || 0) * 15,
      challengeCompletions,
      badges,
      challenges: challenges.map((challenge) => ({ ...challenge, claimed: claims.has(challenge.key) })),
      history: ledger,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/challenges/:key/claim', protect, async (req, res, next) => {
  try {
    const challenge = challenges.find(({ key }) => key === req.params.key);
    if (!challenge) return res.status(404).json({ message: 'Challenge not found.' });
    const eventKey = `challenge:${req.user._id}:${challenge.key}:${dayKey()}`;
    try {
      const claim = await RewardLedger.create({
        user: req.user._id,
        eventKey,
        kind: 'challenge',
        challengeKey: challenge.key,
        points: challenge.points,
        description: `Daily challenge: ${challenge.title}`,
      });
      return res.status(201).json({ message: 'Challenge claimed.', points: claim.points });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'This challenge has already been claimed today.' });
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.get('/leaderboard', protect, async (req, res, next) => {
  try {
    const leaderboard = await RewardLedger.aggregate([
      { $group: { _id: '$user', points: { $sum: '$points' } } },
      { $sort: { points: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'citizen' } },
      { $unwind: '$citizen' },
      { $project: { name: '$citizen.name', points: 1, _id: 0 } },
    ]);
    res.json(leaderboard);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
