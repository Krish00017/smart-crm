const Deal = require('../models/Deal');
const Activity = require('../models/Activity');
const Stage = require('../models/Stage');
const { DEAL_TYPES, ACTIVITY_STATUSES } = require('../config/constants');

class DashboardService {
  /**
   * Get dashboard data
   */
  async getDashboardData(user, filters = {}) {
    const visibilityScope = this.buildVisibilityScope(user);
    
    // Date ranges
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);

    // Get all data in parallel
    const [
      pipelineValue,
      dealsWonThisMonth,
      dealsWonLastMonth,
      newLeadsThisMonth,
      openOpportunities,
      overdueActivities,
      pipelineByStage,
      dealsBySource,
      recentDeals
    ] = await Promise.all([
      // Total pipeline value
      this.getPipelineValue(visibilityScope),
      
      // Deals won this month
      this.getWonDeals(visibilityScope, startOfMonth, today),
      
      // Deals won last month (for comparison)
      this.getWonDeals(visibilityScope, startOfLastMonth, endOfLastMonth),
      
      // New leads this month
      this.getNewLeads(visibilityScope, startOfMonth),
      
      // Open opportunities count
      this.getOpenOpportunities(visibilityScope),
      
      // Overdue activities count
      this.getOverdueActivities(user),
      
      // Pipeline by stage
      this.getPipelineByStage(visibilityScope),
      
      // Deals by source
      this.getDealsBySource(visibilityScope),
      
      // Recent deals
      this.getRecentDeals(visibilityScope)
    ]);

    // Calculate month-over-month change
    const wonValueThisMonth = dealsWonThisMonth.value;
    const wonValueLastMonth = dealsWonLastMonth.value;
    const momChange = wonValueLastMonth > 0 
      ? ((wonValueThisMonth - wonValueLastMonth) / wonValueLastMonth * 100).toFixed(1)
      : 0;

    return {
      kpis: {
        pipelineValue: pipelineValue.total,
        pipelineCount: pipelineValue.count,
        wonThisMonth: {
          count: dealsWonThisMonth.count,
          value: wonValueThisMonth
        },
        momChange: parseFloat(momChange),
        newLeads: newLeadsThisMonth,
        openOpportunities,
        overdueActivities
      },
      charts: {
        pipelineByStage,
        dealsBySource
      },
      recentDeals
    };
  }

  buildVisibilityScope(user) {
    if (user.role === 'admin' || user.role === 'manager') {
      return {};
    }
    
    return {
      $or: [
        { salespersonUserId: user._id },
        { otherSalespersonUserId: user._id },
        { followers: user._id }
      ]
    };
  }

  async getPipelineValue(scope) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          type: DEAL_TYPES.OPPORTUNITY,
          isActive: true,
          wonAt: null,
          lostAt: null
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$value' },
          count: { $sum: 1 }
        }
      }
    ]);

    return result[0] || { total: 0, count: 0 };
  }

  async getWonDeals(scope, startDate, endDate) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          wonAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          value: { $sum: '$value' },
          count: { $sum: 1 }
        }
      }
    ]);

    return result[0] || { value: 0, count: 0 };
  }

  async getNewLeads(scope, startDate) {
    return Deal.countDocuments({
      ...scope,
      type: DEAL_TYPES.LEAD,
      createdAt: { $gte: startDate }
    });
  }

  async getOpenOpportunities(scope) {
    return Deal.countDocuments({
      ...scope,
      type: DEAL_TYPES.OPPORTUNITY,
      isActive: true,
      wonAt: null,
      lostAt: null
    });
  }

  async getOverdueActivities(user) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const query = {
      status: ACTIVITY_STATUSES.PENDING,
      dueDate: { $lt: today }
    };

    if (user.role !== 'admin' && user.role !== 'manager') {
      query.assignedTo = user._id;
    }

    return Activity.countDocuments(query);
  }

  async getPipelineByStage(scope) {
    // Get active stages
    const stages = await Stage.find({
      type: 'active',
      dealType: { $in: ['opportunity', 'both'] },
      isActive: true
    }).sort({ order: 1 });

    // Aggregate deals by stage
    const dealsByStage = await Deal.aggregate([
      {
        $match: {
          ...scope,
          type: DEAL_TYPES.OPPORTUNITY,
          isActive: true,
          wonAt: null,
          lostAt: null
        }
      },
      {
        $group: {
          _id: '$currentStage',
          count: { $sum: 1 },
          value: { $sum: '$value' }
        }
      }
    ]);

    // Map to stage data
    const stageMap = {};
    for (const deal of dealsByStage) {
      stageMap[deal._id?.toString()] = deal;
    }

    return stages.map(stage => ({
      name: stage.name,
      color: stage.color,
      count: stageMap[stage._id.toString()]?.count || 0,
      value: stageMap[stage._id.toString()]?.value || 0
    }));
  }

  async getDealsBySource(scope) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          isActive: true,
          source: { $exists: true, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          value: { $sum: '$value' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    return result.map(item => ({
      source: item._id,
      count: item.count,
      value: item.value
    }));
  }

  async getRecentDeals(scope) {
    return Deal.find({
      ...scope,
      isActive: true
    })
      .populate('currentStage', 'name color')
      .populate('salespersonUserId', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title contactName value currentStage salespersonUserId createdAt')
      .lean();
  }
}

module.exports = new DashboardService();
