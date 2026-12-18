const express = require('express');
const { body } = require('express-validator');
const LostReason = require('../models/LostReason');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/lost-reasons
 * @desc    Get all lost reasons
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.activeOnly === 'true') {
      query.isActive = true;
    }

    const lostReasons = await LostReason.find(query).sort({ name: 1 });
    res.json({ lostReasons });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/lost-reasons
 * @desc    Create a new lost reason
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Lost reason name is required'),
  validate
], async (req, res, next) => {
  try {
    const lostReason = new LostReason(req.body);
    await lostReason.save();
    res.status(201).json({ lostReason });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/lost-reasons/:id
 * @desc    Update a lost reason
 */
router.put('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const lostReason = await LostReason.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!lostReason) {
      return res.status(404).json({ message: 'Lost reason not found' });
    }

    res.json({ lostReason });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/lost-reasons/:id
 * @desc    Delete a lost reason
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const lostReason = await LostReason.findByIdAndDelete(req.params.id);
    
    if (!lostReason) {
      return res.status(404).json({ message: 'Lost reason not found' });
    }

    res.json({ message: 'Lost reason deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
