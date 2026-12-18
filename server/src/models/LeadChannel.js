const mongoose = require('mongoose');

/**
 * Lead capture settings per channel
 */
const leadChannelSchema = new mongoose.Schema({
  // Channel identifier
  channel: {
    type: String,
    enum: ['whatsapp_new_number', 'whatsapp_contact_card'],
    required: true,
    unique: true
  },
  
  // Mode: off, review (goes to inbox), auto (creates lead directly)
  mode: {
    type: String,
    enum: ['off', 'review', 'auto'],
    default: 'review'
  },
  
  // Default owner for auto-created leads
  defaultOwnerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Skip known contacts (don't create inbox items for existing numbers)
  skipKnownNumbers: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LeadChannel', leadChannelSchema);
