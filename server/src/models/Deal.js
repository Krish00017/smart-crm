const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  street: String,
  city: String,
  state: String,
  zip: String,
  country: { type: String, default: 'India' }
}, { _id: false });

const dealSchema = new mongoose.Schema({
  // Basic info
  title: {
    type: String,
    required: [true, 'Deal title is required'],
    trim: true,
    maxlength: [300, 'Title cannot exceed 300 characters']
  },
  type: {
    type: String,
    enum: ['lead', 'opportunity'],
    default: 'lead',
    required: true
  },
  
  // Contact info (denormalized for performance)
  contactId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact'
  },
  contactName: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  mobile: {
    type: String,
    trim: true
  },
  companyName: {
    type: String,
    trim: true
  },
  address: addressSchema,
  websiteUrl: {
    type: String,
    trim: true
  },

  // Deal value
  value: {
    type: Number,
    default: 0,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  recurringRevenue: {
    type: Number,
    default: 0
  },
  recurringPlan: {
    type: String,
    enum: ['monthly', 'quarterly', 'yearly', ''],
    default: ''
  },
  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  expectedCloseDate: {
    type: Date
  },

  // Source tracking
  source: {
    type: String,
    trim: true
  },
  campaign: {
    type: String,
    trim: true
  },
  medium: {
    type: String,
    trim: true
  },
  referredBy: {
    type: String,
    trim: true
  },

  // Tags
  tags: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tag'
  }],

  // Sales team assignment
  salesTeamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  salesperson: {
    type: String,
    trim: true
  },
  salespersonUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  otherSalesperson: {
    type: String,
    trim: true
  },
  otherSalespersonUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Pipeline stage
  currentStage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Stage',
    required: true
  },

  // Win/Loss
  wonAt: Date,
  lostAt: Date,
  lostReasonId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LostReason'
  },
  lostNotes: String,

  // Notes and description
  description: String,
  notes: String,

  // Custom fields (JSON)
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },

  // Relationships
  parentDealId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deal'
  },

  // Status
  isActive: {
    type: Boolean,
    default: true
  },

  // Score (calculated by scoring engine)
  score: {
    type: Number,
    default: 0
  },

  // Last activity timestamp (for "quiet for N days" checks)
  lastActivityAt: {
    type: Date
  },

  // Followers
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes
dealSchema.index({ type: 1, isActive: 1 });
dealSchema.index({ salespersonUserId: 1, isActive: 1 });
dealSchema.index({ currentStage: 1 });
dealSchema.index({ salesTeamId: 1 });
dealSchema.index({ contactId: 1 });
dealSchema.index({ expectedCloseDate: 1 });
dealSchema.index({ wonAt: 1 });
dealSchema.index({ lostAt: 1 });
dealSchema.index({ createdAt: -1 });
dealSchema.index({ lastActivityAt: 1 });
dealSchema.index({ score: -1 });
dealSchema.index({ title: 'text', contactName: 'text', companyName: 'text' });

// Virtual for checking if deal is won
dealSchema.virtual('isWon').get(function() {
  return this.wonAt != null;
});

// Virtual for checking if deal is lost
dealSchema.virtual('isLost').get(function() {
  return this.lostAt != null;
});

// Ensure virtuals are included in JSON
dealSchema.set('toJSON', { virtuals: true });
dealSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Deal', dealSchema);
