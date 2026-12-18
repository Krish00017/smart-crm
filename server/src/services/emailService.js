const nodemailer = require('nodemailer');
const EmailConfig = require('../models/EmailConfig');
const SentEmail = require('../models/SentEmail');
const Template = require('../models/Template');
const Timeline = require('../models/Timeline');
const { TIMELINE_EVENTS, MERGE_FIELDS } = require('../config/constants');

class EmailService {
  /**
   * Get active SMTP transporter
   */
  async getTransporter() {
    const config = await EmailConfig.findOne({ isActive: true });
    
    if (!config) {
      throw new Error('Email not configured');
    }

    return {
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
          user: config.user,
          pass: config.password
        }
      }),
      config
    };
  }

  /**
   * Send email from a deal
   */
  async sendFromDeal(dealId, emailData, user) {
    const Deal = require('../models/Deal');
    const deal = await Deal.findById(dealId)
      .populate('currentStage')
      .populate('salespersonUserId');

    if (!deal) {
      throw new Error('Deal not found');
    }

    const { transporter, config } = await this.getTransporter();

    // Prepare email
    const mailOptions = {
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to: emailData.to,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject: emailData.subject,
      html: emailData.body,
      attachments: emailData.attachments?.map(att => ({
        filename: att.originalName || att.filename,
        path: att.path
      }))
    };

    if (config.replyTo) {
      mailOptions.replyTo = config.replyTo;
    }

    // Send email
    let result;
    try {
      result = await transporter.sendMail(mailOptions);
    } catch (error) {
      // Log failed send
      await SentEmail.create({
        dealId,
        contactId: deal.contactId,
        sentBy: user._id,
        fromEmail: config.fromEmail,
        fromName: config.fromName,
        toEmail: emailData.to,
        toName: emailData.toName,
        cc: emailData.cc,
        bcc: emailData.bcc,
        subject: emailData.subject,
        body: emailData.body,
        isHtml: true,
        attachments: emailData.attachments,
        templateId: emailData.templateId,
        status: 'failed',
        error: error.message
      });

      throw error;
    }

    // Log sent email
    const sentEmail = await SentEmail.create({
      dealId,
      contactId: deal.contactId,
      sentBy: user._id,
      fromEmail: config.fromEmail,
      fromName: config.fromName,
      toEmail: emailData.to,
      toName: emailData.toName,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject: emailData.subject,
      body: emailData.body,
      isHtml: true,
      attachments: emailData.attachments,
      templateId: emailData.templateId,
      status: 'sent',
      messageId: result.messageId
    });

    // Log to timeline
    await Timeline.create({
      eventType: TIMELINE_EVENTS.EMAIL_SENT,
      dealId,
      contactId: deal.contactId,
      userId: user._id,
      userName: user.name,
      title: `Email sent: ${emailData.subject}`,
      metadata: {
        emailTo: emailData.to,
        emailSubject: emailData.subject
      }
    });

    // Update deal's last activity
    deal.lastActivityAt = new Date();
    await deal.save();

    return sentEmail;
  }

  /**
   * Render a template with deal data
   */
  async renderTemplate(templateId, dealId) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    const Deal = require('../models/Deal');
    const deal = await Deal.findById(dealId)
      .populate('currentStage')
      .populate('salespersonUserId');

    if (!deal) {
      throw new Error('Deal not found');
    }

    // Build context for merge fields
    const context = {
      contact_name: deal.contactName || '',
      company_name: deal.companyName || '',
      'deal.title': deal.title || '',
      'deal.value': deal.value?.toLocaleString() || '0',
      'deal.stage': deal.currentStage?.name || '',
      'deal.expected_close_date': deal.expectedCloseDate 
        ? new Date(deal.expectedCloseDate).toLocaleDateString() 
        : '',
      'deal.source': deal.source || '',
      'deal.phone': deal.phone || '',
      'deal.notes': deal.notes || '',
      salesperson: deal.salespersonUserId?.name || deal.salesperson || ''
    };

    // Replace placeholders
    let renderedSubject = template.subject || '';
    let renderedBody = template.body || '';

    for (const [key, value] of Object.entries(context)) {
      const placeholder = `{{${key}}}`;
      renderedSubject = renderedSubject.replace(new RegExp(placeholder, 'g'), value);
      renderedBody = renderedBody.replace(new RegExp(placeholder, 'g'), value);
    }

    return {
      subject: renderedSubject,
      body: renderedBody,
      attachments: template.attachments
    };
  }

  /**
   * Get preview with sample data
   */
  async getPreview(templateId) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Sample data for preview
    const sampleContext = {
      contact_name: 'John Doe',
      company_name: 'Acme Corporation',
      'deal.title': 'Enterprise Software License',
      'deal.value': '50,000',
      'deal.stage': 'Proposal',
      'deal.expected_close_date': new Date().toLocaleDateString(),
      'deal.source': 'Website',
      'deal.phone': '+91 98765 43210',
      'deal.notes': 'Interested in annual subscription',
      salesperson: 'Jane Smith'
    };

    let renderedSubject = template.subject || '';
    let renderedBody = template.body || '';

    for (const [key, value] of Object.entries(sampleContext)) {
      const placeholder = `{{${key}}}`;
      renderedSubject = renderedSubject.replace(new RegExp(placeholder, 'g'), value);
      renderedBody = renderedBody.replace(new RegExp(placeholder, 'g'), value);
    }

    return {
      subject: renderedSubject,
      body: renderedBody,
      attachments: template.attachments
    };
  }

  /**
   * Test SMTP configuration
   */
  async testConfig(configData) {
    const transporter = nodemailer.createTransport({
      host: configData.host,
      port: configData.port,
      secure: configData.secure,
      auth: {
        user: configData.user,
        pass: configData.password
      }
    });

    try {
      await transporter.verify();
      return { success: true, message: 'SMTP connection successful' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  /**
   * Get sent emails for a deal
   */
  async getSentEmails(dealId, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;

    const total = await SentEmail.countDocuments({ dealId });
    
    const emails = await SentEmail.find({ dealId })
      .populate('sentBy', 'name')
      .sort({ sentAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      emails,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get available merge fields
   */
  getMergeFields() {
    return MERGE_FIELDS;
  }
}

module.exports = new EmailService();
