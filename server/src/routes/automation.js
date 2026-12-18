const express = require('express');
const { body } = require('express-validator');
const AutomationRule = require('../models/AutomationRule');
const AutomationLog = require('../models/AutomationLog');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/automation/rules
 * @desc    List automation rules
 */
router.get('/rules', auth, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.activeOnly === 'true') {
      query.isActive = true;
    }
    if (req.query.trigger) {
      query.trigger = req.query.trigger;
    }

    const rules = await AutomationRule.find(query)
      .populate('triggerConfig.stageId', 'name')
      .populate('actions.teamId', 'name')
      .populate('createdBy', 'name')
      .sort({ priority: -1, createdAt: -1 });

    res.json({ rules });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/automation/rules/:id
 * @desc    Get automation rule by ID
 */
router.get('/rules/:id', auth, async (req, res, next) => {
  try {
    const rule = await AutomationRule.findById(req.params.id)
      .populate('triggerConfig.stageId', 'name')
      .populate('actions.teamId', 'name');

    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/automation/rules
 * @desc    Create a new automation rule
 */
router.post('/rules', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Rule name is required'),
  body('trigger').isIn(['deal_created', 'stage_changed', 'no_activity', 'field_changed'])
    .withMessage('Invalid trigger type'),
  body('actions').isArray({ min: 1 }).withMessage('At least one action is required'),
  validate
], async (req, res, next) => {
  try {
    const rule = new AutomationRule({
      ...req.body,
      createdBy: req.user._id
    });
    await rule.save();

    res.status(201).json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/automation/rules/:id
 * @desc    Update an automation rule
 */
router.put('/rules/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await AutomationRule.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/automation/rules/:id
 * @desc    Delete an automation rule
 */
router.delete('/rules/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await AutomationRule.findByIdAndDelete(req.params.id);
    
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    res.json({ message: 'Rule deleted' });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/automation/rules/:id/toggle
 * @desc    Toggle rule active state
 */
router.post('/rules/:id/toggle', auth, isAdmin, async (req, res, next) => {
  try {
    const rule = await AutomationRule.findById(req.params.id);
    
    if (!rule) {
      return res.status(404).json({ message: 'Rule not found' });
    }

    rule.isActive = !rule.isActive;
    await rule.save();

    res.json({ rule });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/automation/logs
 * @desc    Get automation execution logs
 */
router.get('/logs', auth, isAdmin, async (req, res, next) => {
  try {
    const { ruleId, dealId, page = 1, limit = 20 } = req.query;
    
    const query = {};
    if (ruleId) query.ruleId = ruleId;
    if (dealId) query.dealId = dealId;

    const total = await AutomationLog.countDocuments(query);
    
    const logs = await AutomationLog.find(query)
      .populate('ruleId', 'name')
      .populate('dealId', 'title')
      .sort({ executedAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
