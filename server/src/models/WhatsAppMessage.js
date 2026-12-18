const mongoose = require('mongoose');

const whatsAppMessageSchema = new mongoose.Schema({
  // WhatsApp message ID (for deduplication)
  waMessageId: {
    type: String,
    unique: true,
    sparse: true
  },
  
  // Phone number (normalized, last 10 digits for matching)
  phone: {
    type: String,
    required: true,
    index: true
  },
  
  // Full phone with country code
  fullPhone: {
    type: String
  },
  
  // Direction: inbound or outbound
  direction: {
    type: String,
    enum: ['inbound', 'outbound'],
    required: true
  },
  
  // Message type
  type: {
    type: String,
    enum: ['text', 'image', 'document', 'audio', 'video', 'other'],
    default: 'text'
  },
  
  // Message content
  body: {
    type: String
  },
  
  // For media messages
  mediaPath: String,
  mediaMime: String,
  fileName: String,
  
  // Status: queued, sent, delivered, read, failed
  status: {
    type: String,
    enum: ['queued', 'sent', 'delivered', 'read', 'failed'],
    default: 'queued'
  },
  
  // Error message if failed
  error: String,
  
  // Linked entities
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    index: true
  },
  
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    index: true
  },
  
  // Who sent this (for outbound)
  sentByUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  sentByUserName: String,
  
  // Template used (if any)
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Template'
  },
  
  // Connection used (for multi-number support)
  connectionId: String,
  
  // JID (WhatsApp internal ID)
  jid: String

}, {
  timestamps: true
});

// Indexes
whatsAppMessageSchema.index({ dealId: 1, createdAt: -1 });
whatsAppMessageSchema.index({ contactId: 1, createdAt: -1 });
whatsAppMessageSchema.index({ phone: 1, createdAt: -1 });
whatsAppMessageSchema.index({ status: 1 });

module.exports = mongoose.model('WhatsAppMessage', whatsAppMessageSchema);
