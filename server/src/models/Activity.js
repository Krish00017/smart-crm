const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  // Activity type (fixed types)
  type: {
    type: String,
    enum: ['call', 'email', 'meeting', 'task', 'follow_up', 'note'],
    required: true
  },
  
  // Title/Subject
  title: {
    type: String,
    required: [true, 'Activity title is required'],
    trim: true,
    maxlength: [300, 'Title cannot exceed 300 characters']
  },
  
  // Description/Details
  description: {
    type: String
  },

  // Linked deal
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    required: true,
    index: true
  },

  // Linked contact (denormalized from deal for queries)
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
    index: true
  },

  // Assignment
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Scheduling
  dueDate: {
    type: Date,
    required: true,
    index: true
  },
  dueTime: {
    type: String // HH:mm format
  },
  duration: {
    type: Number, // in minutes
    default: 30
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled'],
    default: 'pending',
    index: true
  },
  completedAt: {
    type: Date
  },
  outcomeNote: {
    type: String // Note added when marking as done
  },

  // Priority
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },

  // For automatically created activities (from stage tasks)
  isAutoCreated: {
    type: Boolean,
    default: false
  },
  stageTaskId: {
    type: mongoose.Schema.Types.ObjectId
  },

  // Reminder
  reminderSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound indexes for common queries
activitySchema.index({ assignedTo: 1, status: 1, dueDate: 1 });
activitySchema.index({ dealId: 1, createdAt: -1 });
activitySchema.index({ contactId: 1, createdAt: -1 });
activitySchema.index({ status: 1, dueDate: 1 }); // For overdue queries

// Virtual for checking if overdue
activitySchema.virtual('isOverdue').get(function() {
  if (this.status !== 'pending') return false;
  return new Date() > new Date(this.dueDate);
});

activitySchema.set('toJSON', { virtuals: true });
activitySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Activity', activitySchema);
