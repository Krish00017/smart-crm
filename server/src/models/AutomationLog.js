const mongoose = require('mongoose');

/**
 * Log of automation rule executions
 */
const automationLogSchema = new mongoose.Schema({
  ruleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AutomationRule',
    required: true
  },
  ruleName: String,
  
  dealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal',
    required: true
  },
  
  trigger: String,
  
  actionsExecuted: [{
    type: String,
    result: String,
    error: String
  }],
  
  success: {
    type: Boolean,
    default: true
  },
  
  error: String,
  
  executedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
automationLogSchema.index({ ruleId: 1, createdAt: -1 });
automationLogSchema.index({ dealId: 1, createdAt: -1 });
automationLogSchema.index({ executedAt: -1 });

module.exports = mongoose.model('AutomationLog', automationLogSchema);
