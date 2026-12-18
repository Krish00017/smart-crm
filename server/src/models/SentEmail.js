const mongoose = require('mongoose');

/**
 * Sent emails log (Mail Desk - Sent folder)
 */
const sentEmailSchema = new mongoose.Schema({
  // Linked deal
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    index: true
  },
  
  // Linked contact
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    index: true
  },
  
  // Sender
  sentBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Email details
  fromEmail: {
    type: String,
    required: true
  },
  fromName: String,
  
  toEmail: {
    type: String,
    required: true
  },
  toName: String,
  
  cc: [String],
  bcc: [String],
  
  subject: {
    type: String,
    required: true
  },
  
  body: {
    type: String,
    required: true
  },
  
  // HTML or plain text
  isHtml: {
    type: Boolean,
    default: true
  },
  
  // Attachments
  attachments: [{
    filename: String,
    path: String,
    size: Number
  }],
  
  // Template used (if any)
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Template'
  },
  
  // Delivery status
  status: {
    type: String,
    enum: ['sent', 'failed', 'bounced'],
    default: 'sent'
  },
  
  // Error if failed
  error: String,
  
  // Message ID from SMTP server
  messageId: String,
  
  sentAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
sentEmailSchema.index({ sentBy: 1, sentAt: -1 });
sentEmailSchema.index({ toEmail: 1 });
sentEmailSchema.index({ sentAt: -1 });

module.exports = mongoose.model('SentEmail', sentEmailSchema);
