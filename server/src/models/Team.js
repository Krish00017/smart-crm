const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Team name is required'],
    trim: true,
    unique: true,
    maxlength: [100, 'Team name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true
  },
  leaderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  // For round-robin assignment
  lastAssignedIndex: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

teamSchema.index({ leaderId: 1 });
teamSchema.index({ members: 1 });

module.exports = mongoose.model('Team', teamSchema);
