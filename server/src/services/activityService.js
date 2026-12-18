const Activity = require('../models/Activity');
const Deal = require('../models/Deal');
const Timeline = require('../models/Timeline');
const { ACTIVITY_STATUSES, TIMELINE_EVENTS } = require('../config/constants');
const eventBus = require('./eventBus');

class ActivityService {
  /**
   * Build visibility scope for activity queries
   */
  buildVisibilityScope(user) {
    if (user.role === 'admin' || user.role === 'manager') {
      return {};
    }
    
    return { assignedTo: user._id };
  }

  /**
   * Create a new activity
   */
  async create(activityData, user) {
    const activity = new Activity({
      ...activityData,
      createdBy: user._id
    });
    await activity.save();

    // Update deal's last activity timestamp
    if (activity.dealId) {
      await Deal.findByIdAndUpdate(activity.dealId, {
        lastActivityAt: new Date()
      });

      // Log to timeline
      await Timeline.create({
        eventType: TIMELINE_EVENTS.ACTIVITY_LOGGED,
        dealId: activity.dealId,
        contactId: activity.contactId,
        activityId: activity._id,
        userId: user._id,
        userName: user.name,
        title: `${activity.type} scheduled: ${activity.title}`,
        metadata: {
          activityType: activity.type
        }
      });
    }

    eventBus.emit('activity.created', { activity, user });

    return activity;
  }

  /**
   * Update an activity
   */
  async update(activityId, updates, user) {
    const activity = await Activity.findById(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }

    Object.assign(activity, updates);
    await activity.save();

    eventBus.emit('activity.updated', { activity, user });

    return activity;
  }

  /**
   * Mark activity as complete
   */
  async complete(activityId, user, outcomeNote = null) {
    const activity = await Activity.findById(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }

    activity.status = ACTIVITY_STATUSES.COMPLETED;
    activity.completedAt = new Date();
    if (outcomeNote) {
      activity.outcomeNote = outcomeNote;
    }
    await activity.save();

    // Update deal's last activity timestamp
    if (activity.dealId) {
      await Deal.findByIdAndUpdate(activity.dealId, {
        lastActivityAt: new Date()
      });

      // Log to timeline
      await Timeline.create({
        eventType: TIMELINE_EVENTS.ACTIVITY_COMPLETED,
        dealId: activity.dealId,
        contactId: activity.contactId,
        activityId: activity._id,
        userId: user._id,
        userName: user.name,
        title: `${activity.type} completed: ${activity.title}`,
        metadata: {
          activityType: activity.type,
          note: outcomeNote
        }
      });
    }

    eventBus.emit('activity.completed', { activity, user });

    return activity;
  }

  /**
   * Reschedule/snooze an activity
   */
  async reschedule(activityId, newDueDate, user) {
    const activity = await Activity.findById(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }

    const oldDueDate = activity.dueDate;
    activity.dueDate = newDueDate;
    await activity.save();

    eventBus.emit('activity.rescheduled', { activity, user, oldDueDate });

    return activity;
  }

  /**
   * Cancel an activity
   */
  async cancel(activityId, user) {
    const activity = await Activity.findById(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }

    activity.status = ACTIVITY_STATUSES.CANCELLED;
    await activity.save();

    eventBus.emit('activity.cancelled', { activity, user });

    return activity;
  }

  /**
   * Delete an activity
   */
  async delete(activityId, user) {
    const activity = await Activity.findByIdAndDelete(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }

    eventBus.emit('activity.deleted', { activity, user });

    return activity;
  }

  /**
   * Get activity by ID
   */
  async getById(activityId, user) {
    const activity = await Activity.findById(activityId)
      .populate('dealId', 'title contactName')
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name');

    if (!activity) {
      return null;
    }

    // Check visibility
    if (user.role !== 'admin' && user.role !== 'manager') {
      if (activity.assignedTo._id.toString() !== user._id.toString()) {
        throw new Error('Access denied');
      }
    }

    return activity;
  }

  /**
   * List activities with filters
   */
  async list(filters, user, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;
    
    const query = {
      ...this.buildVisibilityScope(user)
    };

    // Filter by person
    if (filters.assignedTo) {
      query.assignedTo = filters.assignedTo;
    }

    // Filter by deal
    if (filters.dealId) {
      query.dealId = filters.dealId;
    }

    // Filter by contact
    if (filters.contactId) {
      query.contactId = filters.contactId;
    }

    // Filter by type
    if (filters.type) {
      query.type = filters.type;
    }

    // Filter by status
    if (filters.status) {
      query.status = filters.status;
    }

    // Date range filters
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (filters.overdue) {
      query.status = ACTIVITY_STATUSES.PENDING;
      query.dueDate = { $lt: today };
    } else if (filters.today) {
      query.dueDate = { $gte: today, $lt: tomorrow };
    } else if (filters.upcoming) {
      query.status = ACTIVITY_STATUSES.PENDING;
      query.dueDate = { $gte: tomorrow };
    }

    // Custom date range
    if (filters.fromDate) {
      query.dueDate = { ...query.dueDate, $gte: new Date(filters.fromDate) };
    }
    if (filters.toDate) {
      query.dueDate = { ...query.dueDate, $lte: new Date(filters.toDate) };
    }

    // Search
    if (filters.search) {
      query.title = { $regex: filters.search, $options: 'i' };
    }

    const total = await Activity.countDocuments(query);
    
    const activities = await Activity.find(query)
      .populate('dealId', 'title contactName companyName')
      .populate('assignedTo', 'name')
      .sort({ dueDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      activities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get activity counts for quick chips
   */
  async getCounts(user) {
    const baseQuery = this.buildVisibilityScope(user);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const [late, todayCount, upcoming, done] = await Promise.all([
      Activity.countDocuments({
        ...baseQuery,
        status: ACTIVITY_STATUSES.PENDING,
        dueDate: { $lt: today }
      }),
      Activity.countDocuments({
        ...baseQuery,
        status: ACTIVITY_STATUSES.PENDING,
        dueDate: { $gte: today, $lt: tomorrow }
      }),
      Activity.countDocuments({
        ...baseQuery,
        status: ACTIVITY_STATUSES.PENDING,
        dueDate: { $gte: tomorrow, $lte: nextWeek }
      }),
      Activity.countDocuments({
        ...baseQuery,
        status: ACTIVITY_STATUSES.COMPLETED
      })
    ]);

    return { late, today: todayCount, upcoming, done };
  }

  /**
   * Get My Day data
   */
  async getMyDayData(user, targetUserId = null) {
    const userId = targetUserId || user._id;
    
    // Check if user can view target user's data
    if (targetUserId && user.role !== 'admin' && user.role !== 'manager') {
      if (targetUserId.toString() !== user._id.toString()) {
        throw new Error('Access denied');
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const baseQuery = { assignedTo: userId, status: ACTIVITY_STATUSES.PENDING };

    // Get activities
    const [lateActivities, todayActivities, upcomingActivities] = await Promise.all([
      Activity.find({
        ...baseQuery,
        dueDate: { $lt: today }
      })
        .populate('dealId', 'title contactName companyName')
        .sort({ dueDate: 1 })
        .limit(10),
      
      Activity.find({
        ...baseQuery,
        dueDate: { $gte: today, $lt: tomorrow }
      })
        .populate('dealId', 'title contactName companyName')
        .sort({ dueDate: 1 }),
      
      Activity.find({
        ...baseQuery,
        dueDate: { $gte: tomorrow, $lte: nextWeek }
      })
        .populate('dealId', 'title contactName companyName')
        .sort({ dueDate: 1 })
        .limit(10)
    ]);

    // Get KPIs
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const [
      dealsWonThisMonth,
      totalValueWonThisMonth,
      openDeals,
      overdueActivities
    ] = await Promise.all([
      Deal.countDocuments({
        salespersonUserId: userId,
        wonAt: { $gte: startOfMonth }
      }),
      Deal.aggregate([
        {
          $match: {
            salespersonUserId: userId,
            wonAt: { $gte: startOfMonth }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$value' }
          }
        }
      ]),
      Deal.countDocuments({
        salespersonUserId: userId,
        isActive: true,
        type: 'opportunity',
        wonAt: null,
        lostAt: null
      }),
      Activity.countDocuments({
        assignedTo: userId,
        status: ACTIVITY_STATUSES.PENDING,
        dueDate: { $lt: today }
      })
    ]);

    // Get "needs attention" items
    const [noNextStep, closeDatePassed, quietDeals] = await Promise.all([
      // Deals with no pending activity
      this.getDealsWithNoNextStep(userId),
      // Deals with close date in the past
      Deal.find({
        salespersonUserId: userId,
        isActive: true,
        wonAt: null,
        lostAt: null,
        expectedCloseDate: { $lt: today }
      }).select('_id title contactName value expectedCloseDate').limit(5),
      // Deals quiet for 14 days
      Deal.find({
        salespersonUserId: userId,
        isActive: true,
        wonAt: null,
        lostAt: null,
        lastActivityAt: { $lt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) }
      }).select('_id title contactName value lastActivityAt').limit(5)
    ]);

    return {
      greeting: this.getGreeting(),
      kpis: {
        dealsWon: dealsWonThisMonth,
        valueWon: totalValueWonThisMonth[0]?.total || 0,
        openDeals,
        overdueActivities
      },
      activities: {
        late: lateActivities,
        today: todayActivities,
        upcoming: upcomingActivities
      },
      needsAttention: {
        noNextStep,
        closeDatePassed,
        quietDeals
      }
    };
  }

  /**
   * Get deals with no pending activity
   */
  async getDealsWithNoNextStep(userId) {
    // Get all deal IDs that have pending activities
    const dealsWithActivities = await Activity.distinct('dealId', {
      status: ACTIVITY_STATUSES.PENDING
    });

    // Find open deals not in that list
    return Deal.find({
      salespersonUserId: userId,
      isActive: true,
      type: 'opportunity',
      wonAt: null,
      lostAt: null,
      _id: { $nin: dealsWithActivities }
    }).select('_id title contactName value').limit(5);
  }

  /**
   * Get time-appropriate greeting
   */
  getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }
}

module.exports = new ActivityService();
