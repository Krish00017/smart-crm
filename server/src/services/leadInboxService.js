const LeadInbox = require('../models/LeadInbox');
const LeadChannel = require('../models/LeadChannel');
const Contact = require('../models/Contact');
const Deal = require('../models/Deal');
const Stage = require('../models/Stage');
const dealService = require('./dealService');
const eventBus = require('./eventBus');

class LeadInboxService {
  /**
   * Process incoming WhatsApp contact (new number or contact card)
   */
  async processIncoming(channel, contactData, sharedBy = null) {
    // Get channel settings
    const channelConfig = await LeadChannel.findOne({ channel });
    
    // Default to 'review' mode if no config
    const mode = channelConfig?.mode || 'review';

    if (mode === 'off') {
      return { processed: false, reason: 'Channel is off' };
    }

    // Normalize phone
    const phoneNormalized = contactData.phone?.replace(/\D/g, '').slice(-10);

    // Check for existing contact (skip known numbers)
    if (channelConfig?.skipKnownNumbers && phoneNormalized) {
      const existingContact = await Contact.findOne({ phoneNormalized });
      if (existingContact) {
        // Check if there's already an active lead for this contact
        const activeLead = await Deal.findOne({
          contactId: existingContact._id,
          type: 'lead',
          isActive: true,
          wonAt: null,
          lostAt: null
        });

        if (activeLead) {
          return { 
            processed: false, 
            reason: 'Active lead already exists',
            dealId: activeLead._id
          };
        }
      }
    }

    // Check for duplicate in inbox
    if (phoneNormalized) {
      const existingInbox = await LeadInbox.findOne({
        phoneNormalized,
        status: 'pending'
      });

      if (existingInbox) {
        return {
          processed: false,
          reason: 'Already in inbox',
          inboxId: existingInbox._id
        };
      }
    }

    if (mode === 'auto') {
      // Auto-create lead
      return this.autoCreateLead(channel, contactData, sharedBy, channelConfig);
    }

    // Review mode - add to inbox
    const inboxItem = await LeadInbox.create({
      channel,
      name: contactData.name,
      phone: contactData.phone,
      sharedBy: sharedBy?._id,
      sharedByName: sharedBy?.name,
      status: 'pending',
      rawData: contactData.rawData
    });

    eventBus.emit('leadInbox.created', { inboxItem, channel });

    return {
      processed: true,
      mode: 'review',
      inboxId: inboxItem._id
    };
  }

  /**
   * Auto-create lead from incoming data
   */
  async autoCreateLead(channel, contactData, sharedBy, channelConfig) {
    // Find or create contact
    let contact = null;
    const phoneNormalized = contactData.phone?.replace(/\D/g, '').slice(-10);

    if (phoneNormalized) {
      contact = await Contact.findOne({ phoneNormalized });
    }

    if (!contact) {
      contact = await Contact.create({
        name: contactData.name || 'Unknown',
        phone: contactData.phone,
        source: `WhatsApp - ${channel}`
      });
    }

    // Determine owner
    let ownerId = channelConfig?.defaultOwnerId;
    if (!ownerId && sharedBy) {
      ownerId = sharedBy._id;
    }

    // Get first lead stage
    const firstStage = await Stage.findOne({
      type: 'active',
      dealType: { $in: ['lead', 'both'] }
    }).sort({ order: 1 });

    // Create lead
    const deal = await Deal.create({
      title: `Lead: ${contactData.name || contactData.phone}`,
      type: 'lead',
      contactId: contact._id,
      contactName: contact.name,
      phone: contact.phone,
      source: `WhatsApp - ${channel}`,
      salespersonUserId: ownerId,
      currentStage: firstStage?._id
    });

    // Create inbox record (marked as accepted)
    await LeadInbox.create({
      channel,
      name: contactData.name,
      phone: contactData.phone,
      sharedBy: sharedBy?._id,
      sharedByName: sharedBy?.name,
      status: 'accepted',
      dealId: deal._id,
      contactId: contact._id,
      handledAt: new Date()
    });

    eventBus.emit('leadInbox.autoCreated', { deal, contact, channel });

    return {
      processed: true,
      mode: 'auto',
      dealId: deal._id,
      contactId: contact._id
    };
  }

  /**
   * Accept a pending inbox item
   */
  async accept(inboxId, acceptData, user) {
    const inboxItem = await LeadInbox.findById(inboxId);
    
    if (!inboxItem) {
      throw new Error('Inbox item not found');
    }

    if (inboxItem.status !== 'pending') {
      throw new Error('Item is not pending');
    }

    // Find or create contact
    let contact = null;
    const phoneNormalized = acceptData.phone?.replace(/\D/g, '').slice(-10);

    if (phoneNormalized) {
      contact = await Contact.findOne({ phoneNormalized });
    }

    if (!contact) {
      contact = await Contact.create({
        name: acceptData.name || inboxItem.name || 'Unknown',
        phone: acceptData.phone || inboxItem.phone,
        email: acceptData.email,
        companyName: acceptData.companyName,
        ownerId: acceptData.ownerId || user._id,
        source: `WhatsApp - ${inboxItem.channel}`
      });
    }

    // Check for existing active lead
    const existingLead = await Deal.findOne({
      contactId: contact._id,
      type: 'lead',
      isActive: true,
      wonAt: null,
      lostAt: null
    });

    if (existingLead) {
      // Update inbox item to point to existing lead
      inboxItem.status = 'accepted';
      inboxItem.dealId = existingLead._id;
      inboxItem.contactId = contact._id;
      inboxItem.handledBy = user._id;
      inboxItem.handledAt = new Date();
      await inboxItem.save();

      return {
        inboxItem,
        deal: existingLead,
        contact,
        isExisting: true
      };
    }

    // Get first lead stage
    const firstStage = await Stage.findOne({
      type: 'active',
      dealType: { $in: ['lead', 'both'] }
    }).sort({ order: 1 });

    // Create lead
    const deal = await dealService.create({
      title: acceptData.title || `Lead: ${contact.name}`,
      type: 'lead',
      contactId: contact._id,
      contactName: contact.name,
      phone: contact.phone,
      email: contact.email,
      companyName: contact.companyName,
      notes: acceptData.note,
      source: `WhatsApp - ${inboxItem.channel}`,
      salespersonUserId: acceptData.ownerId || user._id,
      currentStage: firstStage?._id
    }, user);

    // Update inbox item
    inboxItem.status = 'accepted';
    inboxItem.dealId = deal._id;
    inboxItem.contactId = contact._id;
    inboxItem.handledBy = user._id;
    inboxItem.handledAt = new Date();
    await inboxItem.save();

    eventBus.emit('leadInbox.accepted', { inboxItem, deal, contact, user });

    return {
      inboxItem,
      deal,
      contact,
      isExisting: false
    };
  }

  /**
   * Dismiss a pending inbox item
   */
  async dismiss(inboxId, user) {
    const inboxItem = await LeadInbox.findById(inboxId);
    
    if (!inboxItem) {
      throw new Error('Inbox item not found');
    }

    if (inboxItem.status !== 'pending') {
      throw new Error('Item is not pending');
    }

    inboxItem.status = 'dismissed';
    inboxItem.handledBy = user._id;
    inboxItem.handledAt = new Date();
    await inboxItem.save();

    eventBus.emit('leadInbox.dismissed', { inboxItem, user });

    return inboxItem;
  }

  /**
   * Restore a dismissed inbox item
   */
  async restore(inboxId, user) {
    const inboxItem = await LeadInbox.findById(inboxId);
    
    if (!inboxItem) {
      throw new Error('Inbox item not found');
    }

    if (inboxItem.status !== 'dismissed') {
      throw new Error('Item is not dismissed');
    }

    inboxItem.status = 'pending';
    inboxItem.handledBy = null;
    inboxItem.handledAt = null;
    await inboxItem.save();

    return inboxItem;
  }

  /**
   * Get inbox items
   */
  async list(filters = {}, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;
    
    const query = {};

    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.channel) {
      query.channel = filters.channel;
    }

    const total = await LeadInbox.countDocuments(query);
    
    const items = await LeadInbox.find(query)
      .populate('sharedBy', 'name')
      .populate('handledBy', 'name')
      .populate('dealId', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get pending count for badge
   */
  async getPendingCount() {
    return LeadInbox.countDocuments({ status: 'pending' });
  }

  /**
   * Get/update channel settings
   */
  async getChannelSettings() {
    const channels = ['whatsapp_new_number', 'whatsapp_contact_card'];
    const settings = [];

    for (const channel of channels) {
      let config = await LeadChannel.findOne({ channel });
      
      if (!config) {
        // Create default config
        config = await LeadChannel.create({
          channel,
          mode: 'review',
          skipKnownNumbers: true
        });
      }

      settings.push(config);
    }

    return settings;
  }

  async updateChannelSettings(channel, updates) {
    const config = await LeadChannel.findOneAndUpdate(
      { channel },
      updates,
      { new: true, upsert: true }
    );

    return config;
  }
}

module.exports = new LeadInboxService();
