const mongoose = require('mongoose');

const conditionSchema = new mongoose.Schema({
  field: {
    type: String,
    required: true
  },
  operator: {
    type: String,
    enum: ['is', 'is_not', 'contains', 'more_than', 'less_than', 'at_least', 'at_most', 'is_filled', 'is_empty'],
    required: true
  },
  value: mongoose.Schema.Types.Mixed
}, { _id: true });

const actionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['plan_activity', 'assign_round_robin', 'notify_salesperson', 'set_field'],
    required: true
  },
  // For plan_activity
  activityType: String,
  activityTitle: String,
  offsetDays: Number,
  
  // For assign_round_robin
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
  
  // For set_field
  fieldName: String,
  fieldValue: mongoose.Schema.Types.Mixed
}, { _id: true });

const automationRuleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Rule name is required'],
    trim: true,
    maxlength: [100, 'Rule name cannot exceed 100 characters']
  },
  
  description: {
    type: String,
    trim: true
  },
  
  // Trigger type
  trigger: {
    type: String,
    enum: ['deal_created', 'stage_changed', 'no_activity', 'field_changed'],
    required: true
  },
  
  // Trigger-specific config
  triggerConfig: {
    // For stage_changed: which stage
    stageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Stage' },
    // For no_activity: days threshold
    daysThreshold: Number,
    // For field_changed: which field
    fieldName: String,
    // For deal_created: deal type (lead/opportunity)
    dealType: { type: String, enum: ['lead', 'opportunity', 'any'] }
  },
  
  // Conditions (all must match)
  conditions: {
    type: [conditionSchema],
    validate: [v => v.length <= 10, 'Maximum 10 conditions allowed']
  },
  
  // Actions (run in order)
  actions: {
    type: [actionSchema],
    required: true,
    validate: [v => v.length >= 1, 'At least one action is required']
  },
  
  // Priority (for execution order)
  priority: {
    type: Number,
    default: 0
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

// Indexes
automationRuleSchema.index({ trigger: 1, isActive: 1 });
automationRuleSchema.index({ 'triggerConfig.stageId': 1 });
automationRuleSchema.index({ priority: -1 });

module.exports = mongoose.model('AutomationRule', automationRuleSchema);
