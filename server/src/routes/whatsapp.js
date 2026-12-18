const express = require('express');
const { body } = require('express-validator');
const whatsappService = require('../services/whatsappService');
const WhatsAppMessage = require('../models/WhatsAppMessage');
const Deal = require('../models/Deal');
const Contact = require('../models/Contact');
const Template = require('../models/Template');
const Timeline = require('../models/Timeline');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/whatsapp/status
 * @desc    Get WhatsApp connection status
 */
router.get('/status', auth, async (req, res, next) => {
  try {
    const status = whatsappService.getStatus();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/whatsapp/connect
 * @desc    Start WhatsApp connection (generates QR)
 */
router.post('/connect', auth, async (req, res, next) => {
  try {
    // Only admins can connect WhatsApp
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can connect WhatsApp' });
    }

    await whatsappService.connect();
    
    // Wait a bit for QR to generate
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const status = whatsappService.getStatus();
    res.json(status);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/whatsapp/disconnect
 * @desc    Disconnect WhatsApp
 */
router.post('/disconnect', auth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can disconnect WhatsApp' });
    }

    await whatsappService.disconnect();
    res.json({ success: true, message: 'WhatsApp disconnected' });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/whatsapp/send
 * @desc    Send WhatsApp message
 */
router.post('/send', auth, [
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('message').notEmpty().withMessage('Message is required'),
  validate
], async (req, res, next) => {
  try {
    const { phone, message, dealId, contactId, templateId } = req.body;

    // Check WhatsApp is connected
    const status = whatsappService.getStatus();
    if (status.status !== 'connected') {
      return res.status(400).json({ 
        message: 'WhatsApp is not connected. Please connect from Settings > WhatsApp.' 
      });
    }

    // Send the message
    const result = await whatsappService.sendText(phone, message);

    // Save to database
    const waMessage = await WhatsAppMessage.create({
      waMessageId: result.messageId,
      phone: phone.replace(/\D/g, '').slice(-10),
      fullPhone: result.phone,
      direction: 'outbound',
      type: 'text',
      body: message,
      status: 'sent',
      dealId: dealId || undefined,
      contactId: contactId || undefined,
      templateId: templateId || undefined,
      sentByUserId: req.user._id,
      sentByUserName: req.user.name
    });

    // Log to deal timeline if dealId provided
    if (dealId) {
      await Timeline.create({
        eventType: 'whatsapp_sent',
        dealId,
        contactId,
        userId: req.user._id,
        userName: req.user.name,
        title: 'WhatsApp message sent',
        description: message.substring(0, 200) + (message.length > 200 ? '...' : ''),
        metadata: {
          phone: result.phone,
          messageId: result.messageId,
          waMessageId: waMessage._id
        }
      });

      // Update deal's last activity
      await Deal.findByIdAndUpdate(dealId, { lastActivityAt: new Date() });
    }

    res.json({
      success: true,
      messageId: result.messageId,
      waMessage
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/whatsapp/send-template
 * @desc    Send WhatsApp message using template
 */
router.post('/send-template', auth, [
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('templateId').notEmpty().withMessage('Template ID is required'),
  validate
], async (req, res, next) => {
  try {
    const { phone, templateId, dealId, contactId } = req.body;

    // Check WhatsApp is connected
    const status = whatsappService.getStatus();
    if (status.status !== 'connected') {
      return res.status(400).json({ 
        message: 'WhatsApp is not connected. Please connect from Settings > WhatsApp.' 
      });
    }

    // Get template
    const template = await Template.findById(templateId);
    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    // Build template data from deal and contact
    const templateData = {};
    
    if (dealId) {
      const deal = await Deal.findById(dealId).populate('currentStage');
      if (deal) {
        templateData.deal = {
          title: deal.title,
          value: deal.value,
          stage: deal.currentStage?.name || '',
          contactName: deal.contactName,
          companyName: deal.companyName
        };
        templateData.contact_name = deal.contactName;
        templateData.company_name = deal.companyName;
      }
    }

    if (contactId) {
      const contact = await Contact.findById(contactId);
      if (contact) {
        templateData.contact_name = contact.name;
        templateData.company_name = contact.companyName;
        templateData.contact = {
          name: contact.name,
          email: contact.email,
          phone: contact.phone,
          companyName: contact.companyName
        };
      }
    }

    // Render template
    let message = template.body;
    for (const [key, value] of Object.entries(templateData)) {
      if (typeof value === 'string') {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
        message = message.replace(regex, value || '');
      }
    }
    
    // Handle nested keys
    message = message.replace(/\{\{(\w+)\.(\w+)\}\}/gi, (match, obj, prop) => {
      return templateData[obj]?.[prop] || '';
    });

    // Send the message
    const result = await whatsappService.sendText(phone, message);

    // Save to database
    const waMessage = await WhatsAppMessage.create({
      waMessageId: result.messageId,
      phone: phone.replace(/\D/g, '').slice(-10),
      fullPhone: result.phone,
      direction: 'outbound',
      type: 'text',
      body: message,
      status: 'sent',
      dealId: dealId || undefined,
      contactId: contactId || undefined,
      templateId: template._id,
      sentByUserId: req.user._id,
      sentByUserName: req.user.name
    });

    // Log to deal timeline
    if (dealId) {
      await Timeline.create({
        eventType: 'whatsapp_sent',
        dealId,
        contactId,
        userId: req.user._id,
        userName: req.user.name,
        title: `WhatsApp sent: ${template.name}`,
        description: message.substring(0, 200) + (message.length > 200 ? '...' : ''),
        metadata: {
          phone: result.phone,
          messageId: result.messageId,
          templateId: template._id,
          templateName: template.name,
          waMessageId: waMessage._id
        }
      });

      await Deal.findByIdAndUpdate(dealId, { lastActivityAt: new Date() });
    }

    // Update template usage
    await Template.findByIdAndUpdate(templateId, {
      $inc: { usageCount: 1 },
      lastUsedAt: new Date()
    });

    res.json({
      success: true,
      messageId: result.messageId,
      waMessage,
      renderedMessage: message
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/whatsapp/messages
 * @desc    Get WhatsApp messages (with filters)
 */
router.get('/messages', auth, async (req, res, next) => {
  try {
    const { dealId, contactId, phone, page = 1, limit = 50 } = req.query;
    
    const query = {};
    
    if (dealId) query.dealId = dealId;
    if (contactId) query.contactId = contactId;
    if (phone) query.phone = phone.replace(/\D/g, '').slice(-10);

    const total = await WhatsAppMessage.countDocuments(query);
    
    const messages = await WhatsAppMessage.find(query)
      .populate('sentByUserId', 'name')
      .populate('templateId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      messages,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/whatsapp/messages/deal/:dealId
 * @desc    Get WhatsApp messages for a deal (conversation view)
 */
router.get('/messages/deal/:dealId', auth, async (req, res, next) => {
  try {
    const { dealId } = req.params;
    
    const messages = await WhatsAppMessage.find({ dealId })
      .populate('sentByUserId', 'name')
      .sort({ createdAt: 1 }); // Oldest first for chat view

    res.json({ messages });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/whatsapp/check-number
 * @desc    Check if a number is on WhatsApp
 */
router.post('/check-number', auth, async (req, res, next) => {
  try {
    const { phone } = req.body;
    
    const status = whatsappService.getStatus();
    if (status.status !== 'connected') {
      return res.status(400).json({ message: 'WhatsApp is not connected' });
    }

    const isOnWhatsApp = await whatsappService.isOnWhatsApp(phone);
    
    res.json({ phone, isOnWhatsApp });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/whatsapp/templates
 * @desc    Get WhatsApp templates
 */
router.get('/templates', auth, async (req, res, next) => {
  try {
    const templates = await Template.find({
      channel: 'whatsapp',
      isActive: true
    }).sort({ name: 1 });

    res.json({ templates });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/whatsapp/log
 * @desc    Get recent message log (from memory)
 */
router.get('/log', auth, async (req, res, next) => {
  try {
    const log = whatsappService.getMessageLog();
    res.json({ messages: log });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
