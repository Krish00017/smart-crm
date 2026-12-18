const express = require('express');
const reportsService = require('../services/reportsService');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/reports
 * @desc    Get reports data
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const period = req.query.period || 'this_month';
    const data = await reportsService.getReportsData(req.user, period);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/reports/deals
 * @desc    Get deals for report drill-down
 */
router.get('/deals', auth, async (req, res, next) => {
  try {
    const filters = {
      period: req.query.period,
      stageId: req.query.stageId,
      source: req.query.source,
      lostReasonId: req.query.lostReasonId,
      salespersonId: req.query.salespersonId,
      status: req.query.status
    };

    const deals = await reportsService.getDealsForReport(req.user, filters);
    res.json({ deals });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/reports/periods
 * @desc    Get available report periods
 */
router.get('/periods', auth, async (req, res, next) => {
  try {
    const periods = [
      { value: 'today', label: 'Today' },
      { value: 'this_week', label: 'This Week' },
      { value: 'this_month', label: 'This Month' },
      { value: 'last_month', label: 'Last Month' },
      { value: 'this_quarter', label: 'This Quarter' },
      { value: 'this_year', label: 'This Year' },
      { value: 'last_12_months', label: 'Last 12 Months' }
    ];

    res.json({ periods });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
