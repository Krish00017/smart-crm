const mongoose = require('mongoose');

/**
 * Lead Inbox - Suggested leads from WhatsApp new numbers and contact cards
 */
const leadInboxSchema = new mongoose.Schema({
  // Source channel
  channel: {
    type: String,
    enum: ['whatsapp_new_number', 'whatsapp_contact_card'],
    required: true
  },
  
  // Contact info captured
  name: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  phoneNormalized: {
    type: String,
    index: true
  },
  
  // For contact cards, the sender
  sharedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  sharedByName: String,
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'accepted', 'dismissed'],
    default: 'pending'
  },
  
  // If accepted, the created deal/contact
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal'
  },
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact'
  },
  
  // Who handled it
  handledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  handledAt: Date,
  
  // Raw data from WhatsApp (for debugging)
  rawData: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes
leadInboxSchema.index({ status: 1, createdAt: -1 });
leadInboxSchema.index({ channel: 1, status: 1 });
leadInboxSchema.index({ phoneNormalized: 1 });

// Normalize phone before save
leadInboxSchema.pre('save', function(next) {
  if (this.phone) {
    this.phoneNormalized = this.phone.replace(/\D/g, '').slice(-10);
  }
  next();
});

module.exports = mongoose.model('LeadInbox', leadInboxSchema);
