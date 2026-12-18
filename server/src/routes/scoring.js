const express = require('express');
const { body } = require('express-validator');
const ScoringRule = require('../models/ScoringRule');
const scoringEngine = require('../services/scoringEngine');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/scoring/rules
 * @desc    List scoring rules
 */
router.get('/rules', auth, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.activeOnly === 'true') {
      query.isActive = true;
    }

    const rules = await ScoringRule.find(query)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ rules });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/scoring/rules/:id
 * @desc    Get scoring rule by ID
 */
router.get('/rules/:id', auth, async (req, res, next) => {
  try {
    const rule = await ScoringRule.findById(req.params.id);

    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/scoring/rules
 * @desc    Create a new scoring rule
 */
router.post('/rules', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Rule name is required'),
  body('field').trim().notEmpty().withMessage('Field is required'),
  body('operator').isIn(['is', 'is_not', 'contains', 'more_than', 'less_than', 'is_filled', 'is_empty'])
    .withMessage('Invalid operator'),
  body('points').isNumeric().withMessage('Points must be a number'),
  validate
], async (req, res, next) => {
  try {
    const rule = new ScoringRule({
      ...req.body,
      createdBy: req.user._id
    });
    await rule.save();

    // Recalculate all scores after adding new rule
    scoringEngine.recalculateAllScores();

    res.status(201).json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/scoring/rules/:id
 * @desc    Update a scoring rule
 */
router.put('/rules/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await ScoringRule.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    // Recalculate all scores after updating rule
    scoringEngine.recalculateAllScores();

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/scoring/rules/:id
 * @desc    Delete a scoring rule
 */
router.delete('/rules/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await ScoringRule.findByIdAndDelete(req.params.id);
    
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    // Recalculate all scores after deleting rule
    scoringEngine.recalculateAllScores();

    res.json({ message: 'Rule deleted' });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/scoring/rules/:id/toggle
 * @desc    Toggle rule active state
 */
router.post('/rules/:id/toggle', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await ScoringRule.findById(req.params.id);
    
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    rule.isActive = !rule.isActive;
    await rule.save();

    // Recalculate all scores
    scoringEngine.recalculateAllScores();

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/scoring/recalculate
 * @desc    Recalculate all deal scores
 */
router.post('/recalculate', auth, isAdmin, async (req, res, next) => {
  try {
    const result = await scoringEngine.recalculateAllScores();
    res.json({ 
      message: 'Scores recalculated',
      dealsProcessed: result.dealsProcessed
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/scoring/bulk
 * @desc    Get scores for multiple deals
 */
router.post('/bulk', auth, async (req, res, next) => {
  try {
    const { dealIds } = req.body;

    if (!Array.isArray(dealIds)) {
      return res.status(400).json({ message: 'dealIds must be an array' });
    }

    const scores = await scoringEngine.getScoresBulk(dealIds);
    res.json({ scores });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/scoring/fields
 * @desc    Get available fields for scoring
 */
router.get('/fields', auth, async (req, res, next) => {
  try {
    const fields = [
      { key: 'value', label: 'Deal Value', type: 'number' },
      { key: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'] },
      { key: 'source', label: 'Source', type: 'text' },
      { key: 'companyName', label: 'Company Name', type: 'text' },
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'tags', label: 'Tags', type: 'array' },
      { key: 'activities_logged', label: 'Activities Logged', type: 'number' },
      { key: 'days_since_activity', label: 'Days Since Last Activity', type: 'number' }
    ];

    res.json({ fields });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
