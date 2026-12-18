const express = require('express');
const { body } = require('express-validator');
const Stage = require('../models/Stage');
const Deal = require('../models/Deal');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/stages
 * @desc    Get all stages
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const { dealType, activeOnly } = req.query;
    
    const query = {};
    if (dealType) {
      query.dealType = { $in: [dealType, 'both'] };
    }
    if (activeOnly === 'true') {
      query.isActive = true;
    }

    const stages = await Stage.find(query).sort({ type: 1, order: 1 });
    res.json({ stages });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/stages/:id
 * @desc    Get stage by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const stage = await Stage.findById(req.params.id);
    
    if (!stage) {
      return res.status(404).json({ message: 'Stage not found' });
    }

    res.json({ stage });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/stages
 * @desc    Create a new stage
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Stage name is required'),
  body('type').isIn(['active', 'won', 'lost']).withMessage('Invalid stage type'),
  validate
], async (req, res, next) => {
  try {
    // Check for duplicate won/lost stages
    if (req.body.type === 'won') {
      const existingWon = await Stage.findOne({ type: 'won', isActive: true });
      if (existingWon) {
        return res.status(400).json({ message: 'A Won stage already exists' });
      }
    }
    if (req.body.type === 'lost') {
      const existingLost = await Stage.findOne({ type: 'lost', isActive: true });
      if (existingLost) {
        return res.status(400).json({ message: 'A Lost stage already exists' });
      }
    }

    // Set order to end if not provided
    if (!req.body.order) {
      const maxOrder = await Stage.findOne({ type: 'active' }).sort({ order: -1 });
      req.body.order = (maxOrder?.order || 0) + 1;
    }

    const stage = new Stage(req.body);
    await stage.save();

    res.status(201).json({ stage });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/stages/:id
 * @desc    Update a stage
 */
router.put('/:id', auth, isAdmin, [
  body('name').optional().trim().notEmpty().withMessage('Stage name cannot be empty'),
  validate
], async (req, res, next) => {
  try {
    // Don't allow changing type of Won/Lost stages
    const existing = await Stage.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Stage not found' });
    }

    if ((existing.type === 'won' || existing.type === 'lost') && req.body.type && req.body.type !== existing.type) {
      return res.status(400).json({ message: 'Cannot change type of Won/Lost stage' });
    }

    const stage = await Stage.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json({ stage });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/stages/reorder
 * @desc    Reorder stages
 */
router.put('/reorder', auth, isAdmin, async (req, res, next) => {
  try {
    const { stageIds } = req.body;

    if (!Array.isArray(stageIds)) {
      return res.status(400).json({ message: 'stageIds must be an array' });
    }

    const updates = stageIds.map((id, index) => ({
      updateOne: {
        filter: { _id: id },
        update: { order: index }
      }
    }));

    await Stage.bulkWrite(updates);

    const stages = await Stage.find().sort({ type: 1, order: 1 });
    res.json({ stages });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/stages/:id
 * @desc    Delete a stage
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const stage = await Stage.findById(req.params.id);
    
    if (!stage) {
      return res.status(404).json({ message: 'Stage not found' });
    }

    // Check if stage has deals
    const dealCount = await Deal.countDocuments({ currentStage: req.params.id });
    if (dealCount > 0) {
      return res.status(400).json({ 
        message: `Cannot delete stage with ${dealCount} deals. Move deals first.` 
      });
    }

    // Don't allow deleting the only Won/Lost stage
    if (stage.type === 'won' || stage.type === 'lost') {
      return res.status(400).json({ message: 'Cannot delete Won/Lost stage' });
    }

    await Stage.findByIdAndDelete(req.params.id);
    res.json({ message: 'Stage deleted' });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/stages/:id/tasks
 * @desc    Add a stage task
 */
router.post('/:id/tasks', auth, isAdmin, [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('activityType').isIn(['call', 'email', 'meeting', 'task', 'follow_up'])
    .withMessage('Invalid activity type'),
  validate
], async (req, res, next) => {
  try {
    const stage = await Stage.findById(req.params.id);
    
    if (!stage) {
      return res.status(404).json({ message: 'Stage not found' });
    }

    stage.stageTasks.push(req.body);
    await stage.save();

    res.status(201).json({ stage });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/stages/:id/tasks/:taskId
 * @desc    Remove a stage task
 */
router.delete('/:id/tasks/:taskId', auth, isAdmin, async (req, res, next) => {
  try {
    const stage = await Stage.findById(req.params.id);
    
    if (!stage) {
      return res.status(404).json({ message: 'Stage not found' });
    }

    stage.stageTasks = stage.stageTasks.filter(
      t => t._id.toString() !== req.params.taskId
    );
    await stage.save();

    res.json({ stage });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
