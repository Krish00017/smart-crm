const Deal = require('../models/Deal');
const Stage = require('../models/Stage');
const LostReason = require('../models/LostReason');
const User = require('../models/User');
const { DEAL_TYPES } = require('../config/constants');

class ReportsService {
  /**
   * Get reports data
   */
  async getReportsData(user, period = 'this_month') {
    const { startDate, endDate } = this.getPeriodDates(period);
    const visibilityScope = this.buildVisibilityScope(user);

    const [
      funnel,
      lostReasons,
      leaderboard,
      sources,
      headlineNumbers
    ] = await Promise.all([
      this.getFunnelData(visibilityScope, startDate, endDate),
      this.getLostReasonsData(visibilityScope, startDate, endDate),
      this.getLeaderboard(visibilityScope, startDate, endDate),
      this.getSourcesData(visibilityScope, startDate, endDate),
      this.getHeadlineNumbers(visibilityScope, startDate, endDate)
    ]);

    return {
      period,
      startDate,
      endDate,
      headline: headlineNumbers,
      funnel,
      lostReasons,
      leaderboard,
      sources
    };
  }

  buildVisibilityScope(user) {
    if (user.role === 'admin' || user.role === 'manager') {
      return {};
    }
    
    return {
      $or: [
        { salespersonUserId: user._id },
        { otherSalespersonUserId: user._id }
      ]
    };
  }

  getPeriodDates(period) {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        break;

      case 'this_week':
        const dayOfWeek = now.getDay();
        startDate = new Date(now);
        startDate.setDate(now.getDate() - dayOfWeek);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;

      case 'this_month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;

      case 'last_month':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        break;

      case 'this_quarter':
        const quarter = Math.floor(now.getMonth() / 3);
        startDate = new Date(now.getFullYear(), quarter * 3, 1);
        endDate = new Date(now.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59);
        break;

      case 'this_year':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
        break;

      case 'last_12_months':
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 12);
        startDate.setHours(0, 0, 0, 0);
        endDate = now;
        break;

      default:
        // Custom dates would be passed in
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = now;
    }

    return { startDate, endDate };
  }

  /**
   * Headline numbers
   */
  async getHeadlineNumbers(scope, startDate, endDate) {
    const dateFilter = { createdAt: { $gte: startDate, $lte: endDate } };

    const [
      totalDeals,
      wonDeals,
      lostDeals,
      openDeals,
      totalValue,
      wonValue
    ] = await Promise.all([
      Deal.countDocuments({ ...scope, ...dateFilter }),
      Deal.countDocuments({ ...scope, wonAt: { $gte: startDate, $lte: endDate } }),
      Deal.countDocuments({ ...scope, lostAt: { $gte: startDate, $lte: endDate } }),
      Deal.countDocuments({ ...scope, isActive: true, wonAt: null, lostAt: null }),
      Deal.aggregate([
        { $match: { ...scope, ...dateFilter } },
        { $group: { _id: null, total: { $sum: '$value' } } }
      ]),
      Deal.aggregate([
        { $match: { ...scope, wonAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, total: { $sum: '$value' } } }
      ])
    ]);

    const closedDeals = wonDeals + lostDeals;
    const winRate = closedDeals > 0 ? ((wonDeals / closedDeals) * 100).toFixed(1) : 0;

    return {
      totalDeals,
      wonDeals,
      lostDeals,
      openDeals,
      totalValue: totalValue[0]?.total || 0,
      wonValue: wonValue[0]?.total || 0,
      winRate: parseFloat(winRate)
    };
  }

  /**
   * Funnel - shows furthest stage reached by deals
   */
  async getFunnelData(scope, startDate, endDate) {
    const stages = await Stage.find({
      type: 'active',
      dealType: { $in: ['opportunity', 'both'] },
      isActive: true
    }).sort({ order: 1 });

    // For each deal, find the furthest stage it reached
    // For simplicity, we'll use the current stage
    const dealsByStage = await Deal.aggregate([
      {
        $match: {
          ...scope,
          type: DEAL_TYPES.OPPORTUNITY,
          createdAt: { $gte: startDate, $lte: endDate }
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

    // Also count won/lost
    const [wonCount, lostCount] = await Promise.all([
      Deal.countDocuments({
        ...scope,
        type: DEAL_TYPES.OPPORTUNITY,
        createdAt: { $gte: startDate, $lte: endDate },
        wonAt: { $ne: null }
      }),
      Deal.countDocuments({
        ...scope,
        type: DEAL_TYPES.OPPORTUNITY,
        createdAt: { $gte: startDate, $lte: endDate },
        lostAt: { $ne: null }
      })
    ]);

    const stageMap = {};
    for (const deal of dealsByStage) {
      stageMap[deal._id?.toString()] = deal;
    }

    const funnel = stages.map(stage => ({
      stageId: stage._id,
      name: stage.name,
      color: stage.color,
      count: stageMap[stage._id.toString()]?.count || 0,
      value: stageMap[stage._id.toString()]?.value || 0
    }));

    // Add won/lost
    funnel.push({ name: 'Won', color: '#10B981', count: wonCount });
    funnel.push({ name: 'Lost', color: '#EF4444', count: lostCount });

    return funnel;
  }

  /**
   * Why we lose - lost reasons breakdown
   */
  async getLostReasonsData(scope, startDate, endDate) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          lostAt: { $gte: startDate, $lte: endDate },
          lostReasonId: { $exists: true }
        }
      },
      {
        $group: {
          _id: '$lostReasonId',
          count: { $sum: 1 },
          value: { $sum: '$value' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Get reason names
    const reasonIds = result.map(r => r._id);
    const reasons = await LostReason.find({ _id: { $in: reasonIds } });
    const reasonMap = {};
    for (const reason of reasons) {
      reasonMap[reason._id.toString()] = reason.name;
    }

    return result.map(item => ({
      reasonId: item._id,
      reason: reasonMap[item._id?.toString()] || 'Unknown',
      count: item.count,
      value: item.value
    }));
  }

  /**
   * Leaderboard - top salespeople
   */
  async getLeaderboard(scope, startDate, endDate) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          wonAt: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$salespersonUserId',
          wonCount: { $sum: 1 },
          wonValue: { $sum: '$value' }
        }
      },
      {
        $sort: { wonValue: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get user names
    const userIds = result.map(r => r._id).filter(Boolean);
    const users = await User.find({ _id: { $in: userIds } }).select('name');
    const userMap = {};
    for (const user of users) {
      userMap[user._id.toString()] = user.name;
    }

    return result.map((item, index) => ({
      rank: index + 1,
      userId: item._id,
      name: userMap[item._id?.toString()] || 'Unknown',
      wonCount: item.wonCount,
      wonValue: item.wonValue
    }));
  }

  /**
   * Sources breakdown
   */
  async getSourcesData(scope, startDate, endDate) {
    const result = await Deal.aggregate([
      {
        $match: {
          ...scope,
          createdAt: { $gte: startDate, $lte: endDate },
          source: { $exists: true, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
          value: { $sum: '$value' },
          wonCount: {
            $sum: { $cond: [{ $ne: ['$wonAt', null] }, 1, 0] }
          },
          wonValue: {
            $sum: { $cond: [{ $ne: ['$wonAt', null] }, '$value', 0] }
          }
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
      value: item.value,
      wonCount: item.wonCount,
      wonValue: item.wonValue,
      conversionRate: item.count > 0 
        ? ((item.wonCount / item.count) * 100).toFixed(1) 
        : 0
    }));
  }

  /**
   * Get deals for drill-down
   */
  async getDealsForReport(user, filters) {
    const visibilityScope = this.buildVisibilityScope(user);
    const { startDate, endDate } = this.getPeriodDates(filters.period || 'this_month');

    const query = { ...visibilityScope };

    // Apply filters
    if (filters.stageId) {
      query.currentStage = filters.stageId;
    }
    if (filters.source) {
      query.source = filters.source;
    }
    if (filters.lostReasonId) {
      query.lostReasonId = filters.lostReasonId;
    }
    if (filters.salespersonId) {
      query.salespersonUserId = filters.salespersonId;
    }
    if (filters.status === 'won') {
      query.wonAt = { $gte: startDate, $lte: endDate };
    } else if (filters.status === 'lost') {
      query.lostAt = { $gte: startDate, $lte: endDate };
    } else {
      query.createdAt = { $gte: startDate, $lte: endDate };
    }

    return Deal.find(query)
      .populate('currentStage', 'name color')
      .populate('salespersonUserId', 'name')
      .sort({ createdAt: -1 })
      .limit(100);
  }
}

module.exports = new ReportsService();
