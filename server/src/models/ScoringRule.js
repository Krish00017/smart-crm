const mongoose = require('mongoose');

const scoringRuleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Rule name is required'],
    trim: true
  },
  
  // Field to evaluate
  field: {
    type: String,
    required: true
    // Allowed fields: deal fields, 'tags', 'activities_logged', 'days_since_activity'
  },
  
  // Condition
  operator: {
    type: String,
    enum: ['is', 'is_not', 'contains', 'more_than', 'less_than', 'is_filled', 'is_empty'],
    required: true
  },
  
  value: mongoose.Schema.Types.Mixed,
  
  // Points to add (can be negative)
  points: {
    type: Number,
    required: true
  },
  
  isActive: {
    type: Boolean,
    default: true
  },
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

scoringRuleSchema.index({ isActive: 1 });

module.exports = mongoose.model('ScoringRule', scoringRuleSchema);
