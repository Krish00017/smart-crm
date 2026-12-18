const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  street: String,
  city: String,
  state: String,
  zip: String,
  country: { type: String, default: 'India' }
}, { _id: false });

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Contact name is required'],
    trim: true,
    maxlength: [200, 'Name cannot exceed 200 characters']
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    sparse: true,
    index: true
  },
  phone: {
    type: String,
    trim: true,
    index: true
  },
  mobile: {
    type: String,
    trim: true
  },
  companyName: {
    type: String,
    trim: true
  },
  jobTitle: {
    type: String,
    trim: true
  },
  address: addressSchema,
  website: {
    type: String,
    trim: true
  },
  source: {
    type: String,
    trim: true
  },
  tags: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tag'
  }],
  notes: {
    type: String
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  // For duplicate detection
  phoneNormalized: {
    type: String,
    index: true
  }
}, {
  timestamps: true
});

// Compound indexes
contactSchema.index({ name: 'text', companyName: 'text', email: 'text' });
contactSchema.index({ ownerId: 1, isActive: 1 });
contactSchema.index({ companyName: 1 });

// Normalize phone before save
contactSchema.pre('save', function(next) {
  if (this.phone) {
    // Extract last 10 digits for Indian phone normalization
    this.phoneNormalized = this.phone.replace(/\D/g, '').slice(-10);
  }
  next();
});

module.exports = mongoose.model('Contact', contactSchema);
