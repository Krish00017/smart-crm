const express = require('express');
const { body } = require('express-validator');
const activityService = require('../services/activityService');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/activities
 * @desc    List activities with filters
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const filters = {
      assignedTo: req.query.assignedTo,
      dealId: req.query.dealId,
      contactId: req.query.contactId,
      type: req.query.type,
      status: req.query.status,
      overdue: req.query.overdue === 'true',
      today: req.query.today === 'true',
      upcoming: req.query.upcoming === 'true',
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
      search: req.query.search
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20
    };

    const result = await activityService.list(filters, req.user, pagination);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/activities/counts
 * @desc    Get activity counts for quick chips
 */
router.get('/counts', auth, async (req, res, next) => {
  try {
    const counts = await activityService.getCounts(req.user);
    res.json(counts);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/activities/:id
 * @desc    Get activity by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const activity = await activityService.getById(req.params.id, req.user);
    
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    res.json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/activities
 * @desc    Create a new activity
 */
router.post('/', auth, [
  body('type').isIn(['call', 'email', 'meeting', 'task', 'follow_up', 'note'])
    .withMessage('Invalid activity type'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('dealId').notEmpty().withMessage('Deal ID is required'),
  body('dueDate').notEmpty().withMessage('Due date is required'),
  body('assignedTo').notEmpty().withMessage('Assignee is required'),
  validate
], async (req, res, next) => {
  try {
    const activity = await activityService.create(req.body, req.user);
    res.status(201).json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/activities/:id
 * @desc    Update an activity
 */
router.put('/:id', auth, async (req, res, next) => {
  try {
    const activity = await activityService.update(req.params.id, req.body, req.user);
    res.json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/activities/:id/complete
 * @desc    Mark activity as complete
 */
router.post('/:id/complete', auth, async (req, res, next) => {
  try {
    const { outcomeNote } = req.body;
    const activity = await activityService.complete(req.params.id, req.user, outcomeNote);
    res.json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/activities/:id/reschedule
 * @desc    Reschedule/snooze an activity
 */
router.post('/:id/reschedule', auth, [
  body('dueDate').notEmpty().withMessage('New due date is required'),
  validate
], async (req, res, next) => {
  try {
    const activity = await activityService.reschedule(
      req.params.id,
      new Date(req.body.dueDate),
      req.user
    );
    res.json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/activities/:id/cancel
 * @desc    Cancel an activity
 */
router.post('/:id/cancel', auth, async (req, res, next) => {
  try {
    const activity = await activityService.cancel(req.params.id, req.user);
    res.json({ activity });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/activities/:id
 * @desc    Delete an activity
 */
router.delete('/:id', auth, async (req, res, next) => {
  try {
    await activityService.delete(req.params.id, req.user);
    res.json({ message: 'Activity deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
