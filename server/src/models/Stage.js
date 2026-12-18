const mongoose = require('mongoose');

const stageTaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  activityType: {
    type: String,
    enum: ['call', 'email', 'meeting', 'task', 'follow_up'],
    required: true
  },
  offsetDays: {
    type: Number,
    default: 0, // 0 = same day as stage transition
    min: 0
  }
}, { _id: true });

const stageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Stage name is required'],
    trim: true,
    maxlength: [100, 'Stage name cannot exceed 100 characters']
  },
  type: {
    type: String,
    enum: ['active', 'won', 'lost'],
    default: 'active',
    required: true
  },
  color: {
    type: String,
    default: '#3B82F6' // Blue
  },
  order: {
    type: Number,
    required: true
  },
  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  // Stage tasks - activities auto-created when deal reaches this stage
  stageTasks: [stageTaskSchema],
  
  // For pipeline filtering (opportunity vs lead pipelines)
  dealType: {
    type: String,
    enum: ['lead', 'opportunity', 'both'],
    default: 'both'
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
stageSchema.index({ order: 1 });
stageSchema.index({ type: 1 });
stageSchema.index({ dealType: 1, order: 1 });

module.exports = mongoose.model('Stage', stageSchema);
