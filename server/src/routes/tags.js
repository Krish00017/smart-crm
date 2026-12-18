const express = require('express');
const { body } = require('express-validator');
const Tag = require('../models/Tag');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/tags
 * @desc    Get all tags
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const query = {};
    if (req.query.activeOnly === 'true') {
      query.isActive = true;
    }

    const tags = await Tag.find(query).sort({ name: 1 });
    res.json({ tags });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/tags
 * @desc    Create a new tag
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Tag name is required'),
  validate
], async (req, res, next) => {
  try {
    const tag = new Tag(req.body);
    await tag.save();
    res.status(201).json({ tag });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/tags/:id
 * @desc    Update a tag
 */
router.put('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const tag = await Tag.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    res.json({ tag });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/tags/:id
 * @desc    Delete a tag
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const tag = await Tag.findByIdAndDelete(req.params.id);
    
    if (!tag) {
      return res.status(404).json({ message: 'Tag not found' });
    }

    // Note: Tags on deals are not removed automatically
    // They will just not resolve when populated

    res.json({ message: 'Tag deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
