const mongoose = require('mongoose');

/**
 * SMTP configuration for sending emails
 */
const emailConfigSchema = new mongoose.Schema({
  // SMTP settings
  host: {
    type: String,
    required: [true, 'SMTP host is required'],
    trim: true
  },
  port: {
    type: Number,
    required: [true, 'SMTP port is required'],
    default: 587
  },
  secure: {
    type: Boolean,
    default: false // true for 465, false for other ports
  },
  user: {
    type: String,
    required: [true, 'SMTP user is required'],
    trim: true
  },
  // Password is stored encrypted in production
  password: {
    type: String,
    required: [true, 'SMTP password is required']
  },
  
  // From address
  fromName: {
    type: String,
    default: 'Smart CRM'
  },
  fromEmail: {
    type: String,
    required: [true, 'From email is required']
  },
  
  // Reply-to (optional)
  replyTo: String,
  
  // Is this config active?
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Last test result
  lastTestAt: Date,
  lastTestSuccess: Boolean,
  lastTestError: String
}, {
  timestamps: true
});

// Only one active config
emailConfigSchema.index({ isActive: 1 });

module.exports = mongoose.model('EmailConfig', emailConfigSchema);
