const express = require('express');
const { body, query } = require('express-validator');
const dealService = require('../services/dealService');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/deals
 * @desc    List deals with filters
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const filters = {
      type: req.query.type,
      stageId: req.query.stageId,
      salespersonId: req.query.salespersonId,
      teamId: req.query.teamId,
      priority: req.query.priority,
      search: req.query.search,
      tags: req.query.tags ? req.query.tags.split(',') : undefined,
      closingThisMonth: req.query.closingThisMonth === 'true',
      showWon: req.query.showWon === 'true',
      showLost: req.query.showLost === 'true',
      showAll: req.query.showAll === 'true'
    };

    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20
    };

    const result = await dealService.list(filters, req.user, pagination);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/deals/pipeline
 * @desc    Get pipeline data for kanban board
 */
router.get('/pipeline', auth, async (req, res, next) => {
  try {
    const filters = {
      type: req.query.type || 'opportunity',
      salespersonId: req.query.salespersonId,
      teamId: req.query.teamId
    };

    const result = await dealService.getPipelineData(filters, req.user);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/deals/check-active-lead
 * @desc    Check if contact has an active lead
 */
router.get('/check-active-lead', auth, async (req, res, next) => {
  try {
    const { contactId } = req.query;
    
    if (!contactId) {
      return res.status(400).json({ message: 'Contact ID is required' });
    }

    const activeLead = await dealService.hasActiveLead(contactId);
    
    res.json({
      hasActiveLead: !!activeLead,
      deal: activeLead
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/deals/duplicate-check
 * @desc    Check for duplicate deals
 */
router.get('/duplicate-check', auth, async (req, res, next) => {
  try {
    const { email, phone, excludeId } = req.query;

    const duplicate = await dealService.checkDuplicate(email, phone, excludeId);
    
    res.json({
      hasDuplicate: !!duplicate,
      deal: duplicate
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/deals/:id
 * @desc    Get deal by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const deal = await dealService.getById(req.params.id, req.user);
    
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    res.json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/deals
 * @desc    Create a new deal
 */
router.post('/', auth, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('type').isIn(['lead', 'opportunity']).withMessage('Invalid deal type'),
  validate
], async (req, res, next) => {
  try {
    const deal = await dealService.create(req.body, req.user);
    res.status(201).json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/deals/:id
 * @desc    Update a deal
 */
router.put('/:id', auth, async (req, res, next) => {
  try {
    const deal = await dealService.update(req.params.id, req.body, req.user);
    res.json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/deals/:id/transition
 * @desc    Transition deal to a new stage
 */
router.post('/:id/transition', auth, [
  body('stageId').notEmpty().withMessage('Stage ID is required'),
  validate
], async (req, res, next) => {
  try {
    const { stageId, lostReasonId, lostNotes } = req.body;
    
    const deal = await dealService.transition(
      req.params.id,
      stageId,
      req.user,
      { lostReasonId, lostNotes }
    );
    
    res.json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/deals/:id/convert
 * @desc    Convert lead to opportunity
 */
router.post('/:id/convert', auth, async (req, res, next) => {
  try {
    const deal = await dealService.convertToOpportunity(req.params.id, req.user);
    res.json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/deals/:id
 * @desc    Soft delete a deal
 */
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const deal = await dealService.delete(req.params.id, req.user);
    res.json({ message: 'Deal deleted', deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/deals/:id/restore
 * @desc    Restore a soft-deleted deal
 */
router.post('/:id/restore', auth, async (req, res, next) => {
  try {
    const deal = await dealService.restore(req.params.id, req.user);
    res.json({ deal });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/deals/:id/follow
 * @desc    Follow/unfollow a deal
 */
router.post('/:id/follow', auth, async (req, res, next) => {
  try {
    const Deal = require('../models/Deal');
    const deal = await Deal.findById(req.params.id);
    
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    const userId = req.user._id;
    const isFollowing = deal.followers.includes(userId);

    if (isFollowing) {
      deal.followers = deal.followers.filter(f => f.toString() !== userId.toString());
    } else {
      deal.followers.push(userId);
    }

    await deal.save();

    res.json({
      isFollowing: !isFollowing,
      followersCount: deal.followers.length
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
