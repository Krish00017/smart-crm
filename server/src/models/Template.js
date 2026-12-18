const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  mimeType: String,
  size: Number
}, { _id: true });

const templateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Template name is required'],
    trim: true,
    maxlength: [100, 'Template name cannot exceed 100 characters']
  },
  
  // Channel: email or whatsapp
  channel: {
    type: String,
    enum: ['email', 'whatsapp'],
    required: true
  },
  
  // Category
  category: {
    type: String,
    enum: ['general', 'follow_up', 'welcome', 'quotation', 'won', 'lost'],
    default: 'general'
  },
  
  // Subject (email only)
  subject: {
    type: String,
    trim: true
  },
  
  // Message body with merge fields like {{contact_name}}, {{deal.title}}
  body: {
    type: String,
    required: [true, 'Template body is required']
  },
  
  // Attachments (stored file references)
  attachments: [attachmentSchema],
  
  // Active flag
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Usage tracking
  usageCount: {
    type: Number,
    default: 0
  },
  
  lastUsedAt: {
    type: Date
  },
  
  // Created by
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Indexes
templateSchema.index({ channel: 1, category: 1 });
templateSchema.index({ channel: 1, isActive: 1 });
templateSchema.index({ name: 'text' });

module.exports = mongoose.model('Template', templateSchema);
