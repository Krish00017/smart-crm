const mongoose = require('mongoose');

const lostReasonSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Lost reason name is required'],
    trim: true,
    unique: true,
    maxlength: [100, 'Lost reason cannot exceed 100 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LostReason', lostReasonSchema);
