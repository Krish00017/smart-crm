const express = require('express');
const { body } = require('express-validator');
const emailService = require('../services/emailService');
const EmailConfig = require('../models/EmailConfig');
const validate = require('../middleware/validate');
const { auth, isAdmin } = require('../middleware/auth');
const { upload, setUploadDir } = require('../middleware/upload');

const router = express.Router();

/**
 * @route   POST /api/email/send
 * @desc    Send email from a deal
 */
router.post('/send', auth, [
  body('dealId').notEmpty().withMessage('Deal ID is required'),
  body('to').isEmail().withMessage('Valid recipient email is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('body').trim().notEmpty().withMessage('Email body is required'),
  validate
], async (req, res, next) => {
  try {
    const sentEmail = await emailService.sendFromDeal(
      req.body.dealId,
      req.body,
      req.user
    );
    res.json({ sentEmail });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/email/send-with-template
 * @desc    Send email using a template
 */
router.post('/send-with-template', auth, [
  body('dealId').notEmpty().withMessage('Deal ID is required'),
  body('templateId').notEmpty().withMessage('Template ID is required'),
  body('to').isEmail().withMessage('Valid recipient email is required'),
  validate
], async (req, res, next) => {
  try {
    const { dealId, templateId, to, cc, bcc, additionalAttachments } = req.body;

    // Render template
    const rendered = await emailService.renderTemplate(templateId, dealId);

    // Send email
    const sentEmail = await emailService.sendFromDeal(
      dealId,
      {
        to,
        cc,
        bcc,
        subject: rendered.subject,
        body: rendered.body,
        attachments: [...(rendered.attachments || []), ...(additionalAttachments || [])],
        templateId
      },
      req.user
    );

    res.json({ sentEmail });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/email/sent/:dealId
 * @desc    Get sent emails for a deal
 */
router.get('/sent/:dealId', auth, async (req, res, next) => {
  try {
    const pagination = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 20
    };

    const result = await emailService.getSentEmails(req.params.dealId, pagination);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/email/config
 * @desc    Get email configuration (admin only)
 */
router.get('/config', auth, isAdmin, async (req, res, next) => {
  try {
    const config = await EmailConfig.findOne({ isActive: true });
    
    // Don't send password
    const safeConfig = config ? {
      ...config.toObject(),
      password: config.password ? '********' : ''
    } : null;

    res.json({ config: safeConfig });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/email/config
 * @desc    Create/update email configuration
 */
router.post('/config', auth, isAdmin, [
  body('host').trim().notEmpty().withMessage('SMTP host is required'),
  body('port').isNumeric().withMessage('SMTP port is required'),
  body('user').trim().notEmpty().withMessage('SMTP user is required'),
  body('fromEmail').isEmail().withMessage('Valid from email is required'),
  validate
], async (req, res, next) => {
  try {
    // If password is masked, don't update it
    const updateData = { ...req.body };
    if (updateData.password === '********') {
      delete updateData.password;
    }

    // Deactivate existing configs
    await EmailConfig.updateMany({}, { isActive: false });

    // Create new config
    const config = await EmailConfig.findOneAndUpdate(
      { isActive: true },
      { ...updateData, isActive: true },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({ 
      config: {
        ...config.toObject(),
        password: '********'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/email/test
 * @desc    Test SMTP configuration
 */
router.post('/test', auth, isAdmin, [
  body('host').trim().notEmpty().withMessage('SMTP host is required'),
  body('port').isNumeric().withMessage('SMTP port is required'),
  body('user').trim().notEmpty().withMessage('SMTP user is required'),
  body('password').trim().notEmpty().withMessage('Password is required'),
  validate
], async (req, res, next) => {
  try {
    const result = await emailService.testConfig(req.body);
    
    if (result.success) {
      res.json({ success: true, message: result.message });
    } else {
      res.status(400).json({ success: false, message: result.message });
    }
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/email/merge-fields
 * @desc    Get available merge fields
 */
router.get('/merge-fields', auth, async (req, res, next) => {
  try {
    const mergeFields = emailService.getMergeFields();
    res.json({ mergeFields });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/email/upload-attachment
 * @desc    Upload attachment for email
 */
router.post(
  '/upload-attachment',
  auth,
  setUploadDir('email-attachments'),
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      res.json({
        attachment: {
          filename: req.file.filename,
          originalName: req.file.originalname,
          path: req.file.path,
          mimeType: req.file.mimetype,
          size: req.file.size
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
