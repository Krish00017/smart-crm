const Timeline = require('../models/Timeline');

class TimelineService {
  /**
   * Get timeline for a deal
   */
  async getDealTimeline(dealId, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;

    const total = await Timeline.countDocuments({ dealId });
    
    const events = await Timeline.find({ dealId })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      events,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Get timeline for a contact (linked feed across all their deals)
   */
  async getContactTimeline(contactId, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;

    const total = await Timeline.countDocuments({ contactId });
    
    const events = await Timeline.find({ contactId })
      .populate('userId', 'name')
      .populate('dealId', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      events,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Add a note to timeline
   */
  async addNote(dealId, contactId, note, user) {
    return Timeline.create({
      eventType: 'note_added',
      dealId,
      contactId,
      userId: user._id,
      userName: user.name,
      title: 'Note added',
      description: note,
      metadata: { note }
    });
  }

  /**
   * Get all notes (for Notes page)
   */
  async getAllNotes(user, filters = {}, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;

    const query = { eventType: 'note_added' };

    // Visibility: non-admins see only their notes
    if (user.role !== 'admin' && user.role !== 'manager') {
      query.userId = user._id;
    }

    // Filters
    if (filters.userId) {
      query.userId = filters.userId;
    }
    if (filters.search) {
      query.description = { $regex: filters.search, $options: 'i' };
    }
    if (filters.fromDate) {
      query.createdAt = { ...query.createdAt, $gte: new Date(filters.fromDate) };
    }
    if (filters.toDate) {
      query.createdAt = { ...query.createdAt, $lte: new Date(filters.toDate) };
    }

    const total = await Timeline.countDocuments(query);
    
    const notes = await Timeline.find(query)
      .populate('userId', 'name')
      .populate('dealId', 'title contactName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    // Group by day
    const grouped = this.groupByDay(notes);

    return {
      notes: grouped,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Group timeline events by day
   */
  groupByDay(events) {
    const groups = {};

    for (const event of events) {
      const date = new Date(event.createdAt).toLocaleDateString();
      
      if (!groups[date]) {
        groups[date] = {
          date,
          events: []
        };
      }
      
      groups[date].events.push(event);
    }

    return Object.values(groups);
  }
}

module.exports = new TimelineService();
