const express = require('express');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');
const { auth, isAdmin, isManagerOrAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/users
 * @desc    Get all users (admin/manager only)
 */
router.get('/', auth, isManagerOrAdmin, async (req, res, next) => {
  try {
    const { role, teamId, isActive, search } = req.query;
    
    const query = {};
    
    if (role) query.role = role;
    if (teamId) query.teamId = teamId;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('teamId', 'name')
      .sort({ name: 1 });

    res.json({ users });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/users/salespeople
 * @desc    Get assignable salespeople (for dropdowns)
 */
router.get('/salespeople', auth, async (req, res, next) => {
  try {
    const users = await User.find({ 
      isActive: true,
      role: { $in: ['salesperson', 'manager', 'admin'] }
    })
      .select('_id name email role')
      .sort({ name: 1 });

    res.json({ users });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 */
router.get('/:id', auth, isManagerOrAdmin, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('teamId', 'name');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/users
 * @desc    Create a new user (admin only)
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['admin', 'manager', 'salesperson']).withMessage('Invalid role'),
  validate
], async (req, res, next) => {
  try {
    const { name, email, password, phone, role, teamId } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const user = new User({
      name,
      email,
      password,
      phone,
      role,
      teamId
    });
    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/users/:id
 * @desc    Update a user (admin only)
 */
router.put('/:id', auth, isAdmin, [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('role').optional().isIn(['admin', 'manager', 'salesperson']).withMessage('Invalid role'),
  validate
], async (req, res, next) => {
  try {
    const updates = {};
    const allowedFields = ['name', 'email', 'phone', 'role', 'teamId', 'isActive'];
    
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // If updating password
    if (req.body.password) {
      const user = await User.findById(req.params.id);
      user.password = req.body.password;
      await user.save();
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Deactivate a user (admin only)
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    // Don't allow deleting yourself
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot deactivate yourself' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deactivated', user });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
