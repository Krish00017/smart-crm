const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tag name is required'],
    trim: true,
    unique: true,
    maxlength: [50, 'Tag name cannot exceed 50 characters']
  },
  color: {
    type: String,
    default: '#6B7280' // Gray
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

tagSchema.index({ name: 1 });

module.exports = mongoose.model('Tag', tagSchema);
