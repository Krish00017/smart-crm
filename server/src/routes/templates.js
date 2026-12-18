const express = require('express');
const { body } = require('express-validator');
const templateService = require('../services/templateService');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');
const { upload, setUploadDir } = require('../middleware/upload');

const router = express.Router();

/**
 * @route   GET /api/templates
 * @desc    List templates
 */
router.get('/', auth, async (req, res, next) => {
  try {
    const filters = {
      channel: req.query.channel,
      category: req.query.category,
      isActive: req.query.activeOnly === 'true' ? true : undefined,
      search: req.query.search
    };

    const templates = await templateService.list(filters);
    res.json({ templates });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/templates/merge-fields
 * @desc    Get available merge fields
 */
router.get('/merge-fields', auth, async (req, res, next) => {
  try {
    const mergeFields = templateService.getMergeFields();
    res.json({ mergeFields });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/templates/:id
 * @desc    Get template by ID
 */
router.get('/:id', auth, async (req, res, next) => {
  try {
    const template = await templateService.getById(req.params.id);
    
    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json({ template });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/templates/:id/preview
 * @desc    Get template preview with sample data
 */
router.get('/:id/preview', auth, async (req, res, next) => {
  try {
    const preview = await templateService.getPreview(req.params.id);
    res.json(preview);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/templates/:id/render/:dealId
 * @desc    Render template with real deal data
 */
router.get('/:id/render/:dealId', auth, async (req, res, next) => {
  try {
    const Deal = require('../models/Deal');
    const deal = await Deal.findById(req.params.dealId)
      .populate('currentStage')
      .populate('salespersonUserId');

    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    const rendered = await templateService.render(req.params.id, {
      contactName: deal.contactName,
      companyName: deal.companyName,
      title: deal.title,
      value: deal.value,
      stageName: deal.currentStage?.name,
      expectedCloseDate: deal.expectedCloseDate,
      source: deal.source,
      phone: deal.phone,
      notes: deal.notes,
      salesperson: deal.salespersonUserId?.name || deal.salesperson
    });

    res.json(rendered);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/templates
 * @desc    Create a new template
 */
router.post('/', auth, isAdmin, [
  body('name').trim().notEmpty().withMessage('Template name is required'),
  body('channel').isIn(['email', 'whatsapp']).withMessage('Invalid channel'),
  body('body').trim().notEmpty().withMessage('Template body is required'),
  validate
], async (req, res, next) => {
  try {
    const template = await templateService.create(req.body, req.user);
    res.status(201).json({ template });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/templates/:id
 * @desc    Update a template
 */
router.put('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    const template = await templateService.update(req.params.id, req.body);
    res.json({ template });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/templates/:id/attachments
 * @desc    Add attachment to template
 */
router.post(
  '/:id/attachments',
  auth,
  isAdmin,
  setUploadDir('templates'),
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const attachmentData = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        mimeType: req.file.mimetype,
        size: req.file.size
      };

      const template = await templateService.addAttachment(req.params.id, attachmentData);
      res.status(201).json({ template });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @route   DELETE /api/templates/:id/attachments/:attachmentId
 * @desc    Remove attachment from template
 */
router.delete('/:id/attachments/:attachmentId', auth, isAdmin, async (req, res, next) => {
  try {
    const template = await templateService.removeAttachment(
      req.params.id,
      req.params.attachmentId
    );
    res.json({ template });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/templates/:id
 * @desc    Delete a template
 */
router.delete('/:id', auth, isAdmin, async (req, res, next) => {
  try {
    await templateService.delete(req.params.id);
    res.json({ message: 'Template deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
