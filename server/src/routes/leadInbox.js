const express = require('express');
const { body } = require('express-validator');
const leadInboxService = require('../services/leadInboxService');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/lead-inbox
 * @desc    Get lead inbox items
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      channel: req.query.channel
    };
    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20
    };

    const result = await leadInboxService.list(filters, pagination);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/lead-inbox/pending-count
 * @desc    Get pending inbox count (for badge)
 */
router.get('/pending-count', auth, async (req, res, next) => {
  try {
    const count = await leadInboxService.getPendingCount();
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/lead-inbox/:id/accept
 * @desc    Accept a pending inbox item
 */
router.post('/:id/accept', auth, [
  body('name').optional().trim(),
  body('phone').optional().trim(),
  body('email').optional().isEmail().normalizeEmail(),
  validate
], async (req, res, next) => {
  try {
    const result = await leadInboxService.accept(req.params.id, req.body, req.user);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/lead-inbox/:id/dismiss
 * @desc    Dismiss a pending inbox item
 */
router.post('/:id/dismiss', auth, async (req, res, next) => {
  try {
    const inboxItem = await leadInboxService.dismiss(req.params.id, req.user);
    res.json({ inboxItem });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/lead-inbox/:id/restore
 * @desc    Restore a dismissed inbox item
 */
router.post('/:id/restore', auth, async (req, res, next) => {
  try {
    const inboxItem = await leadInboxService.restore(req.params.id, req.user);
    res.json({ inboxItem });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/lead-inbox/channels
 * @desc    Get lead capture channel settings
 */
router.get('/channels', auth, async (req, res, next) => {
  try {
    const channels = await leadInboxService.getChannelSettings();
    res.json({ channels });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/lead-inbox/channels/:channel
 * @desc    Update lead capture channel settings
 */
router.put('/channels/:channel', auth, isAdmin, [
  body('mode').optional().isIn(['off', 'review', 'auto']).withMessage('Invalid mode'),
  validate
], async (req, res, next) => {
  try {
    const channel = await leadInboxService.updateChannelSettings(
      req.params.channel,
      req.body
    );
    res.json({ channel });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/lead-inbox/incoming
 * @desc    Process incoming WhatsApp contact (webhook endpoint)
 * This would be called by WhatsApp integration
 */
router.post('/incoming', async (req, res, next) => {
  try {
    const { channel, contactData, sharedById } = req.body;
    
    // Find the user who shared (if applicable)
    let sharedBy = null;
    if (sharedById) {
      const User = require('../models/User');
      sharedBy = await User.findById(sharedById);
    }

    const result = await leadInboxService.processIncoming(channel, contactData, sharedBy);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
