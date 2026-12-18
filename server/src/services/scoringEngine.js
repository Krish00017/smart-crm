const ScoringRule = require('../models/ScoringRule');
const Deal = require('../models/Deal');
const Activity = require('../models/Activity');

class ScoringEngine {
  /**
   * Calculate and update score for a single deal
   */
  async calculateDealScore(dealId) {
    const deal = await Deal.findById(dealId).populate('tags');
    if (!deal) return 0;

    const rules = await ScoringRule.find({ isActive: true });
    let totalScore = 0;

    for (const rule of rules) {
      if (await this.evaluateRule(rule, deal)) {
        totalScore += rule.points;
      }
    }

    // Ensure score is not negative
    totalScore = Math.max(0, totalScore);

    // Update deal score
    await Deal.findByIdAndUpdate(dealId, { score: totalScore });

    return totalScore;
  }

  /**
   * Recalculate scores for all active deals
   * Called after scoring rules change
   */
  async recalculateAllScores() {
    const deals = await Deal.find({ isActive: true }).select('_id');
    
    const results = await Promise.all(
      deals.map(deal => this.calculateDealScore(deal._id))
    );

    return {
      dealsProcessed: deals.length,
      scores: results
    };
  }

  /**
   * Evaluate a single rule against a deal
   */
  async evaluateRule(rule, deal) {
    const { field, operator, value } = rule;
    
    // Get field value
    const fieldValue = await this.getFieldValue(deal, field);

    return this.evaluateCondition(fieldValue, operator, value);
  }

  /**
   * Get field value from deal
   */
  async getFieldValue(deal, field) {
    // Special computed fields
    switch (field) {
      case 'activities_logged':
        return Activity.countDocuments({ dealId: deal._id });

      case 'days_since_activity':
        if (!deal.lastActivityAt) return Infinity;
        return Math.floor((Date.now() - deal.lastActivityAt) / (1000 * 60 * 60 * 24));

      case 'tags':
        return deal.tags?.map(t => t.name || t.toString()) || [];

      default:
        // Handle nested paths
        const parts = field.split('.');
        let value = deal;
        
        for (const part of parts) {
          if (value === null || value === undefined) return undefined;
          value = value[part];
        }

        return value;
    }
  }

  /**
   * Evaluate a condition
   */
  evaluateCondition(fieldValue, operator, value) {
    switch (operator) {
      case 'is':
        return fieldValue == value;
      
      case 'is_not':
        return fieldValue != value;
      
      case 'contains':
        if (typeof fieldValue === 'string') {
          return fieldValue.toLowerCase().includes(value.toLowerCase());
        }
        if (Array.isArray(fieldValue)) {
          return fieldValue.some(v => 
            typeof v === 'string' 
              ? v.toLowerCase().includes(value.toLowerCase())
              : v == value
          );
        }
        return false;
      
      case 'more_than':
        return Number(fieldValue) > Number(value);
      
      case 'less_than':
        return Number(fieldValue) < Number(value);
      
      case 'is_filled':
        return fieldValue !== null && fieldValue !== undefined && fieldValue !== '';
      
      case 'is_empty':
        return fieldValue === null || fieldValue === undefined || fieldValue === '';
      
      default:
        return false;
    }
  }

  /**
   * Get scores in bulk for multiple deals
   */
  async getScoresBulk(dealIds) {
    const deals = await Deal.find({ 
      _id: { $in: dealIds } 
    }).select('_id score');

    return deals.reduce((acc, deal) => {
      acc[deal._id.toString()] = deal.score;
      return acc;
    }, {});
  }
}

module.exports = new ScoringEngine();
