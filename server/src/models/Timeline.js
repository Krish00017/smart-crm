const mongoose = require('mongoose');

/**
 * Timeline events for deals and contacts
 * Stores all events: stage changes, emails sent, notes, activities, etc.
 */
const timelineSchema = new mongoose.Schema({
  // Event type
  eventType: {
    type: String,
    enum: [
      'deal_created',
      'stage_changed',
      'deal_won',
      'deal_lost',
      'activity_logged',
      'activity_completed',
      'note_added',
      'email_sent',
      'whatsapp_sent',
      'field_changed',
      'deal_converted',
      'deal_assigned',
      'deal_restored'
    ],
    required: true
  },

  // Linked entities
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    index: true
  },
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    index: true
  },
  activityId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Activity'
  },

  // Who triggered this event
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: String, // Denormalized for display

  // Event details
  title: {
    type: String,
    required: true
  },
  description: String,

  // Event-specific data
  metadata: {
    // For stage_changed
    fromStage: { type: mongoose.Schema.Types.ObjectId, ref: 'Stage' },
    toStage: { type: mongoose.Schema.Types.ObjectId, ref: 'Stage' },
    fromStageName: String,
    toStageName: String,
    
    // For email_sent
    emailTo: String,
    emailSubject: String,
    
    // For whatsapp_sent
    whatsappTo: String,
    
    // For field_changed
    fieldName: String,
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    
    // For deal_lost
    lostReason: String,
    
    // For activity events
    activityType: String,
    
    // For deal_assigned
    assignedFrom: String,
    assignedTo: String,
    
    // General
    note: String
  }
}, {
  timestamps: true
});

// Indexes for fast timeline queries
timelineSchema.index({ dealId: 1, createdAt: -1 });
timelineSchema.index({ contactId: 1, createdAt: -1 });
timelineSchema.index({ userId: 1, createdAt: -1 });
timelineSchema.index({ eventType: 1, createdAt: -1 });

module.exports = mongoose.model('Timeline', timelineSchema);
