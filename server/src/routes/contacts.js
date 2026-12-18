const express = require('express');
const { body } = require('express-validator');
const Contact = require('../models/Contact');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/contacts
 * @desc    List contacts with filters
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const { search, ownerId, hasDeals, page = 1, limit = 20 } = req.query;
    
    const query = { isActive: true };

    // Visibility scope
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      query.ownerId = req.user._id;
    } else if (ownerId) {
      query.ownerId = ownerId;
    }

    if (search) {
      query.$text = { $search: search };
    }

    const total = await Contact.countDocuments(query);
    
    const contacts = await Contact.find(query)
      .populate('ownerId', 'name')
      .populate('tags', 'name color')
      .sort({ name: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      contacts,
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

/**
 * @route   GET /api/contacts/search
 * @desc    Search contacts (for autocomplete)
 */
router.get('/search', auth, async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q || q.length < 2) {
      return res.json({ contacts: [] });
    }

    const contacts = await Contact.find({
      isActive: true,
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
        { companyName: { $regex: q, $options: 'i' } }
      ]
    })
      .select('_id name email phone companyName')
      .limit(parseInt(limit));

    res.json({ contacts });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/contacts/without-leads
 * @desc    Get contacts without active leads
 */
router.get('/without-leads', auth, async (req, res, next) => {
  try {
    const Deal = require('../models/Deal');
    
    // Get all contact IDs that have active leads
    const contactsWithLeads = await Deal.distinct('contactId', {
      type: 'lead',
      isActive: true,
      wonAt: null,
      lostAt: null
    });

    const { search, page = 1, limit = 20 } = req.query;
    
    const query = {
      isActive: true,
      _id: { $nin: contactsWithLeads }
    };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Contact.countDocuments(query);
    
    const contacts = await Contact.find(query)
      .select('_id name email phone companyName')
      .sort({ name: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      contacts,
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

/**
 * @route   GET /api/contacts/match
 * @desc    Find contact by email or phone
 */
router.get('/match', auth, async (req, res, next) => {
  try {
    const { email, phone } = req.query;
    
    const conditions = [];
    if (email) {
      conditions.push({ email: email.toLowerCase() });
    }
    if (phone) {
      const phoneNormalized = phone.replace(/\D/g, '').slice(-10);
      conditions.push({ phoneNormalized });
    }

    if (conditions.length === 0) {
      return res.json({ contact: null });
    }

    const contact = await Contact.findOne({
      isActive: true,
      $or: conditions
    });

    res.json({ contact });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/contacts/:id
 * @desc    Get contact by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const contact = await Contact.findById(req.params.id)
      .populate('ownerId', 'name')
      .populate('tags', 'name color');

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json({ contact });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/contacts
 * @desc    Create a new contact
 */
router.post('/', auth, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  validate
], async (req, res, next) => {
  try {
    const contact = new Contact({
      ...req.body,
      ownerId: req.body.ownerId || req.user._id
    });
    await contact.save();

    res.status(201).json({ contact });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/contacts/:id
 * @desc    Update a contact
 */
router.put('/:id', auth, async (req, res, next) => {
  try {
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json({ contact });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/contacts/:id
 * @desc    Soft delete a contact
 */
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }

    res.json({ message: 'Contact deleted', contact });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
