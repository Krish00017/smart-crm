const express = require('express');
const activityService = require('../services/activityService');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/my-day
 * @desc    Get My Day data
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const targetUserId = req.query.userId || null;
    const data = await activityService.getMyDayData(req.user, targetUserId);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
