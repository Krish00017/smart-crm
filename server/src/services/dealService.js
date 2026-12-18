const Deal = require('../models/Deal');
const Activity = require('../models/Activity');
const Stage = require('../models/Stage');
const Timeline = require('../models/Timeline');
const { DEAL_TYPES, TIMELINE_EVENTS } = require('../config/constants');
const automationEngine = require('./automationEngine');
const scoringEngine = require('./scoringEngine');
const eventBus = require('./eventBus');

class DealService {
  /**
   * Build visibility scope for deal queries based on user role
   * Non-admins see only their own deals
   */
  buildVisibilityScope(user) {
    if (user.role === 'admin' || user.role === 'manager') {
      return {}; // See all
    }
    
    // Salesperson sees their own deals
    return {
      $or: [
        { salespersonUserId: user._id },
        { otherSalespersonUserId: user._id },
        { followers: user._id }
      ]
    };
  }

  /**
   * Create a new deal
   */
  async create(dealData, user) {
    // Set initial stage if not provided
    if (!dealData.currentStage) {
      const firstStage = await Stage.findOne({ 
        type: 'active',
        dealType: { $in: [dealData.type, 'both'] }
      }).sort({ order: 1 });
      
      if (!firstStage) {
        throw new Error('No active stage found');
      }
      dealData.currentStage = firstStage._id;
    }

    // Set salesperson if not provided
    if (!dealData.salespersonUserId) {
      dealData.salespersonUserId = user._id;
      dealData.salesperson = user.name;
    }

    const deal = new Deal(dealData);
    await deal.save();

    // Log timeline event
    await this.logTimeline(deal, TIMELINE_EVENTS.DEAL_CREATED, user, {
      title: `${deal.type === 'lead' ? 'Lead' : 'Opportunity'} created`
    });

    // Calculate initial score
    await scoringEngine.calculateDealScore(deal._id);

    // Emit event for automation
    eventBus.emit('deal.created', { deal, user });

    // Run automation rules
    await automationEngine.runTrigger('deal_created', deal, user);

    // Create stage tasks if any
    await this.createStageTasks(deal, user);

    return deal;
  }

  /**
   * Update a deal (only changed fields)
   */
  async update(dealId, updates, user) {
    const deal = await Deal.findById(dealId);
    if (!deal) {
      throw new Error('Deal not found');
    }

    // Track changed fields for automation
    const changedFields = [];
    for (const [key, value] of Object.entries(updates)) {
      if (deal[key] !== value) {
        changedFields.push({ field: key, oldValue: deal[key], newValue: value });
      }
    }

    // Apply updates
    Object.assign(deal, updates);
    deal.lastActivityAt = new Date();
    await deal.save();

    // Log field changes
    for (const change of changedFields) {
      if (['title', 'value', 'priority', 'expectedCloseDate', 'salespersonUserId'].includes(change.field)) {
        await this.logTimeline(deal, TIMELINE_EVENTS.FIELD_CHANGED, user, {
          title: `${change.field} updated`,
          metadata: {
            fieldName: change.field,
            oldValue: change.oldValue,
            newValue: change.newValue
          }
        });
      }
    }

    // Recalculate score
    await scoringEngine.calculateDealScore(deal._id);

    // Run field_changed automations
    for (const change of changedFields) {
      await automationEngine.runTrigger('field_changed', deal, user, {
        fieldName: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue
      });
    }

    eventBus.emit('deal.updated', { deal, user, changedFields });

    return deal;
  }

  /**
   * Transition deal to a new stage
   */
  async transition(dealId, newStageId, user, options = {}) {
    const deal = await Deal.findById(dealId).populate('currentStage');
    if (!deal) {
      throw new Error('Deal not found');
    }

    const newStage = await Stage.findById(newStageId);
    if (!newStage) {
      throw new Error('Stage not found');
    }

    const oldStage = deal.currentStage;
    const oldStageName = oldStage?.name || 'Unknown';

    // Handle Won/Lost stages
    if (newStage.type === 'won') {
      deal.wonAt = new Date();
      deal.lostAt = null;
      deal.probability = 100;
    } else if (newStage.type === 'lost') {
      deal.lostAt = new Date();
      deal.wonAt = null;
      deal.probability = 0;
      
      if (options.lostReasonId) {
        deal.lostReasonId = options.lostReasonId;
      }
      if (options.lostNotes) {
        deal.lostNotes = options.lostNotes;
      }
    } else {
      // Clear won/lost dates if moving back to active stage
      deal.wonAt = null;
      deal.lostAt = null;
      deal.lostReasonId = null;
      deal.lostNotes = null;
      
      // Update probability from stage
      if (newStage.probability) {
        deal.probability = newStage.probability;
      }
    }

    deal.currentStage = newStageId;
    deal.lastActivityAt = new Date();
    await deal.save();

    // Log timeline event
    let eventType = TIMELINE_EVENTS.STAGE_CHANGED;
    let title = `Moved from ${oldStageName} to ${newStage.name}`;
    
    if (newStage.type === 'won') {
      eventType = TIMELINE_EVENTS.DEAL_WON;
      title = 'Deal won!';
    } else if (newStage.type === 'lost') {
      eventType = TIMELINE_EVENTS.DEAL_LOST;
      title = 'Deal lost';
    }

    await this.logTimeline(deal, eventType, user, {
      title,
      metadata: {
        fromStage: oldStage?._id,
        toStage: newStage._id,
        fromStageName: oldStageName,
        toStageName: newStage.name,
        lostReason: options.lostNotes
      }
    });

    // Create stage tasks
    await this.createStageTasks(deal, user, newStageId);

    // Run automation
    await automationEngine.runTrigger('stage_changed', deal, user, {
      fromStageId: oldStage?._id,
      toStageId: newStageId
    });

    eventBus.emit('deal.stageChanged', { deal, user, oldStage, newStage });

    if (newStage.type === 'won') {
      eventBus.emit('deal.won', { deal, user });
    } else if (newStage.type === 'lost') {
      eventBus.emit('deal.lost', { deal, user });
    }

    return deal;
  }

  /**
   * Convert lead to opportunity
   */
  async convertToOpportunity(dealId, user) {
    const deal = await Deal.findById(dealId);
    if (!deal) {
      throw new Error('Deal not found');
    }

    if (deal.type !== DEAL_TYPES.LEAD) {
      throw new Error('Deal is already an opportunity');
    }

    // Find first opportunity stage
    const oppStage = await Stage.findOne({
      type: 'active',
      dealType: { $in: ['opportunity', 'both'] }
    }).sort({ order: 1 });

    if (!oppStage) {
      throw new Error('No opportunity stage found');
    }

    deal.type = DEAL_TYPES.OPPORTUNITY;
    deal.currentStage = oppStage._id;
    deal.lastActivityAt = new Date();
    await deal.save();

    await this.logTimeline(deal, TIMELINE_EVENTS.DEAL_CONVERTED, user, {
      title: 'Lead converted to opportunity'
    });

    eventBus.emit('deal.converted', { deal, user });

    return deal;
  }

  /**
   * Soft delete a deal
   */
  async delete(dealId, user) {
    const deal = await Deal.findById(dealId);
    if (!deal) {
      throw new Error('Deal not found');
    }

    deal.isActive = false;
    await deal.save();

    eventBus.emit('deal.deleted', { deal, user });

    return deal;
  }

  /**
   * Restore a soft-deleted deal
   */
  async restore(dealId, user) {
    const deal = await Deal.findById(dealId);
    if (!deal) {
      throw new Error('Deal not found');
    }

    deal.isActive = true;
    deal.wonAt = null;
    deal.lostAt = null;
    deal.lostReasonId = null;
    deal.lostNotes = null;
    await deal.save();

    await this.logTimeline(deal, 'deal_restored', user, {
      title: 'Deal restored'
    });

    eventBus.emit('deal.restored', { deal, user });

    return deal;
  }

  /**
   * Create stage tasks when deal reaches a stage
   */
  async createStageTasks(deal, user, stageId = null) {
    const stage = await Stage.findById(stageId || deal.currentStage);
    if (!stage || !stage.stageTasks || stage.stageTasks.length === 0) {
      return;
    }

    for (const task of stage.stageTasks) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + (task.offsetDays || 0));

      await Activity.create({
        type: task.activityType,
        title: task.title,
        dealId: deal._id,
        contactId: deal.contactId,
        assignedTo: deal.salespersonUserId,
        createdBy: user._id,
        dueDate,
        isAutoCreated: true,
        stageTaskId: task._id
      });
    }
  }

  /**
   * Log timeline event
   */
  async logTimeline(deal, eventType, user, data = {}) {
    await Timeline.create({
      eventType,
      dealId: deal._id,
      contactId: deal.contactId,
      userId: user._id,
      userName: user.name,
      title: data.title,
      description: data.description,
      metadata: data.metadata || {}
    });
  }

  /**
   * Check for duplicate deal
   */
  async checkDuplicate(email, phone, excludeDealId = null) {
    const conditions = [];

    if (email) {
      conditions.push({ email: email.toLowerCase() });
    }

    if (phone) {
      const phoneNormalized = phone.replace(/\D/g, '').slice(-10);
      conditions.push({ 
        phone: { $regex: phoneNormalized + '$' } 
      });
    }

    if (conditions.length === 0) {
      return null;
    }

    const query = {
      $or: conditions,
      isActive: true
    };

    if (excludeDealId) {
      query._id = { $ne: excludeDealId };
    }

    return Deal.findOne(query);
  }

  /**
   * Check if contact has an active lead
   */
  async hasActiveLead(contactId) {
    return Deal.findOne({
      contactId,
      type: DEAL_TYPES.LEAD,
      isActive: true,
      wonAt: null,
      lostAt: null
    });
  }

  /**
   * Get deal with populated fields
   */
  async getById(dealId, user) {
    const deal = await Deal.findById(dealId)
      .populate('currentStage')
      .populate('tags')
      .populate('salesTeamId')
      .populate('salespersonUserId', 'name email')
      .populate('contactId')
      .populate('lostReasonId');

    if (!deal) {
      return null;
    }

    // Check visibility
    if (user.role !== 'admin' && user.role !== 'manager') {
      const isOwner = deal.salespersonUserId?._id?.toString() === user._id.toString() ||
                      deal.otherSalespersonUserId?.toString() === user._id.toString() ||
                      deal.followers?.includes(user._id);
      
      if (!isOwner) {
        throw new Error('Access denied');
      }
    }

    return deal;
  }

  /**
   * List deals with filters
   */
  async list(filters, user, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;
    
    const query = {
      isActive: true,
      ...this.buildVisibilityScope(user)
    };

    // Apply filters
    if (filters.type) {
      query.type = filters.type;
    }
    if (filters.stageId) {
      query.currentStage = filters.stageId;
    }
    if (filters.salespersonId) {
      query.salespersonUserId = filters.salespersonId;
    }
    if (filters.teamId) {
      query.salesTeamId = filters.teamId;
    }
    if (filters.priority) {
      query.priority = filters.priority;
    }
    if (filters.search) {
      query.$text = { $search: filters.search };
    }
    if (filters.tags && filters.tags.length > 0) {
      query.tags = { $in: filters.tags };
    }
    
    // Date filters
    if (filters.closingThisMonth) {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      
      const endOfMonth = new Date(startOfMonth);
      endOfMonth.setMonth(endOfMonth.getMonth() + 1);
      
      query.expectedCloseDate = { $gte: startOfMonth, $lt: endOfMonth };
    }

    // Status filters
    if (filters.showWon) {
      query.wonAt = { $ne: null };
    } else if (filters.showLost) {
      query.lostAt = { $ne: null };
    } else if (!filters.showAll) {
      // Default: exclude won/lost
      query.wonAt = null;
      query.lostAt = null;
    }

    // Run count and find in parallel for better performance
    const [total, deals] = await Promise.all([
      Deal.countDocuments(query),
      Deal.find(query)
        .populate('currentStage', 'name color type')
        .populate('tags', 'name color')
        .populate('salespersonUserId', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean() // Use lean for better performance (plain JS objects)
    ]);

    return {
      deals,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get pipeline data for kanban board
   */
  async getPipelineData(filters, user) {
    const query = {
      isActive: true,
      type: filters.type || DEAL_TYPES.OPPORTUNITY,
      wonAt: null,
      lostAt: null,
      ...this.buildVisibilityScope(user)
    };

    if (filters.salespersonId) {
      query.salespersonUserId = filters.salespersonId;
    }
    if (filters.teamId) {
      query.salesTeamId = filters.teamId;
    }

    // Run stages and deals queries in parallel
    const [stages, deals, wonStage, lostStage] = await Promise.all([
      Stage.find({
        type: 'active',
        dealType: { $in: [filters.type || 'opportunity', 'both'] },
        isActive: true
      }).sort({ order: 1 }).lean(),
      
      Deal.find(query)
        .populate('tags', 'name color')
        .populate('salespersonUserId', 'name')
        .sort({ createdAt: -1 })
        .lean(),
        
      Stage.findOne({ type: 'won', isActive: true }).lean(),
      Stage.findOne({ type: 'lost', isActive: true }).lean()
    ]);

    // Group deals by stage (in-memory, faster than multiple DB queries)
    const dealsByStage = new Map();
    for (const deal of deals) {
      const stageId = deal.currentStage?.toString();
      if (!dealsByStage.has(stageId)) {
        dealsByStage.set(stageId, []);
      }
      dealsByStage.get(stageId).push(deal);
    }

    const pipeline = stages.map(stage => {
      const stageDeals = dealsByStage.get(stage._id.toString()) || [];
      return {
        stage: {
          _id: stage._id,
          name: stage.name,
          color: stage.color,
          order: stage.order
        },
        deals: stageDeals,
        count: stageDeals.length,
        value: stageDeals.reduce((sum, d) => sum + (d.value || 0), 0)
      };
    });

    return {
      pipeline,
      stages,
      wonStage,
      lostStage,
      totalValue: deals.reduce((sum, d) => sum + (d.value || 0), 0),
      totalCount: deals.length
    };
  }
}

module.exports = new DealService();
