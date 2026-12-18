const express = require('express');
const dashboardService = require('../services/dashboardService');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/dashboard
 * @desc    Get dashboard data
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const data = await dashboardService.getDashboardData(req.user);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
