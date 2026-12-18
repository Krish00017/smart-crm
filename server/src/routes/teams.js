const express = require('express');
const { body } = require('express-validator');
const Team = require('../models/Team');
const Deal = require('../models/Deal');
const validate = require('../middleware/validate');
const { auth, isAdmin, isManagerOrAdmin } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/teams
 * @desc    Get all teams with stats
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const teams = await Team.find({ isActive: true })
      .populate('leaderId', 'name email')
      .populate('members', 'name email')
      .sort({ name: 1 });

    // Add stats to each team
    const teamsWithStats = await Promise.all(teams.map(async (team) => {
      const memberIds = team.members.map(m => m._id);
      
      const [openDeals, wonDeals] = await Promise.all([
        Deal.aggregate([
          { 
            $match: { 
              salespersonUserId: { $in: memberIds },
              isActive: true,
              wonAt: null,
              lostAt: null
            }
          },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              value: { $sum: '$value' }
            }
          }
        ]),
        Deal.aggregate([
          { 
            $match: { 
              salespersonUserId: { $in: memberIds },
              wonAt: { $ne: null }
            }
          },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              value: { $sum: '$value' }
            }
          }
        ])
      ]);

      return {
        ...team.toObject(),
        stats: {
          openDeals: openDeals[0]?.count || 0,
          openValue: openDeals[0]?.value || 0,
          wonDeals: wonDeals[0]?.count || 0,
          wonValue: wonDeals[0]?.value || 0
        }
      };
    }));

    res.json({ teams: teamsWithStats });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/teams/:id
 * @desc    Get team by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('leaderId', 'name email')
      .populate('members', 'name email');

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    res.json({ team });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/teams
 * @desc    Create a new team
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Team name is required'),
  validate
], async (req, res, next) => {
  try {
    const team = new Team(req.body);
    await team.save();
    
    // Populate for response
    await team.populate('leaderId', 'name email');
    await team.populate('members', 'name email');

    res.status(201).json({ team });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/teams/:id
 * @desc    Update a team
 */
router.put('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('leaderId', 'name email')
      .populate('members', 'name email');

    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    res.json({ team });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/teams/:id/members
 * @desc    Add member to team
 */
router.post('/:id/members', auth, isManagerOrAdmin, [
  body('userId').notEmpty().withMessage('User ID is required'),
  validate
], async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (!team.members.includes(req.body.userId)) {
      team.members.push(req.body.userId);
      await team.save();
    }

    await team.populate('members', 'name email');
    res.json({ team });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/teams/:id/members/:userId
 * @desc    Remove member from team
 */
router.delete('/:id/members/:userId', auth, isManagerOrAdmin, async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    team.members = team.members.filter(m => m.toString() !== req.params.userId);
    await team.save();

    await team.populate('members', 'name email');
    res.json({ team });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/teams/:id
 * @desc    Delete a team
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    res.json({ message: 'Team deleted', team });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
