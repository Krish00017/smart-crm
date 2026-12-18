const AutomationRule = require('../models/AutomationRule');
const AutomationLog = require('../models/AutomationLog');
const Activity = require('../models/Activity');
const Deal = require('../models/Deal');
const Team = require('../models/Team');
const User = require('../models/User');
const eventBus = require('./eventBus');

class AutomationEngine {
  /**
   * Run automation rules for a specific trigger
   */
  async runTrigger(trigger, deal, user, context = {}) {
    try {
      // Find matching rules
      const rules = await AutomationRule.find({
        trigger,
        isActive: true
      }).sort({ priority: -1 });

      for (const rule of rules) {
        // Check trigger-specific conditions
        if (!this.matchesTriggerConfig(rule, deal, context)) {
          continue;
        }

        // Check all conditions
        if (!await this.checkConditions(rule.conditions, deal)) {
          continue;
        }

        // Execute actions
        await this.executeActions(rule, deal, user);
      }
    } catch (error) {
      console.error('Automation engine error:', error);
    }
  }

  /**
   * Check if trigger config matches
   */
  matchesTriggerConfig(rule, deal, context) {
    const config = rule.triggerConfig || {};

    switch (rule.trigger) {
      case 'deal_created':
        if (config.dealType && config.dealType !== 'any') {
          return deal.type === config.dealType;
        }
        return true;

      case 'stage_changed':
        if (config.stageId) {
          return context.toStageId?.toString() === config.stageId.toString();
        }
        return true;

      case 'field_changed':
        if (config.fieldName) {
          return context.fieldName === config.fieldName;
        }
        return true;

      case 'no_activity':
        // This is handled by the background scanner
        return true;

      default:
        return true;
    }
  }

  /**
   * Check all conditions against a deal
   */
  async checkConditions(conditions, deal) {
    if (!conditions || conditions.length === 0) {
      return true;
    }

    for (const condition of conditions) {
      if (!this.evaluateCondition(condition, deal)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Evaluate a single condition
   */
  evaluateCondition(condition, deal) {
    const { field, operator, value } = condition;
    
    // Get field value from deal
    let fieldValue = this.getFieldValue(deal, field);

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
          return fieldValue.includes(value);
        }
        return false;
      
      case 'more_than':
        return Number(fieldValue) > Number(value);
      
      case 'less_than':
        return Number(fieldValue) < Number(value);
      
      case 'at_least':
        return Number(fieldValue) >= Number(value);
      
      case 'at_most':
        return Number(fieldValue) <= Number(value);
      
      case 'is_filled':
        return fieldValue !== null && fieldValue !== undefined && fieldValue !== '';
      
      case 'is_empty':
        return fieldValue === null || fieldValue === undefined || fieldValue === '';
      
      default:
        return false;
    }
  }

  /**
   * Get field value from deal (supports nested paths)
   */
  getFieldValue(deal, field) {
    // Handle special computed fields
    if (field === 'days_since_activity') {
      if (!deal.lastActivityAt) return Infinity;
      return Math.floor((Date.now() - deal.lastActivityAt) / (1000 * 60 * 60 * 24));
    }

    // Handle tags
    if (field === 'tags') {
      return deal.tags?.map(t => t.toString()) || [];
    }

    // Handle nested paths like 'customFields.industry'
    const parts = field.split('.');
    let value = deal;
    
    for (const part of parts) {
      if (value === null || value === undefined) return undefined;
      value = value[part];
    }

    return value;
  }

  /**
   * Execute all actions for a rule
   */
  async executeActions(rule, deal, user) {
    const actionsExecuted = [];

    try {
      for (const action of rule.actions) {
        const result = await this.executeAction(action, deal, user);
        actionsExecuted.push({
          type: action.type,
          result: result.message || 'Success'
        });
      }

      // Log successful execution
      await AutomationLog.create({
        ruleId: rule._id,
        ruleName: rule.name,
        dealId: deal._id,
        trigger: rule.trigger,
        actionsExecuted,
        success: true
      });

      eventBus.emit('automation.executed', { rule, deal, user });
    } catch (error) {
      // Log failed execution
      await AutomationLog.create({
        ruleId: rule._id,
        ruleName: rule.name,
        dealId: deal._id,
        trigger: rule.trigger,
        actionsExecuted,
        success: false,
        error: error.message
      });

      console.error('Automation action error:', error);
    }
  }

  /**
   * Execute a single action
   */
  async executeAction(action, deal, user) {
    switch (action.type) {
      case 'plan_activity':
        return this.planActivity(action, deal, user);
      
      case 'assign_round_robin':
        return this.assignRoundRobin(action, deal);
      
      case 'notify_salesperson':
        return this.notifySalesperson(action, deal);
      
      case 'set_field':
        return this.setField(action, deal);
      
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Plan an activity
   */
  async planActivity(action, deal, user) {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + (action.offsetDays || 0));

    await Activity.create({
      type: action.activityType || 'task',
      title: action.activityTitle || 'Follow up',
      dealId: deal._id,
      contactId: deal.contactId,
      assignedTo: deal.salespersonUserId,
      createdBy: user._id,
      dueDate,
      isAutoCreated: true
    });

    return { message: `Activity created: ${action.activityTitle}` };
  }

  /**
   * Assign deal using round-robin within a team
   */
  async assignRoundRobin(action, deal) {
    const team = await Team.findById(action.teamId).populate('members');
    
    if (!team || !team.members || team.members.length === 0) {
      throw new Error('Team not found or has no members');
    }

    // Get active members
    const activeMembers = team.members.filter(m => m.isActive);
    if (activeMembers.length === 0) {
      throw new Error('No active members in team');
    }

    // Round-robin: pick next member
    const nextIndex = (team.lastAssignedIndex + 1) % activeMembers.length;
    const assignee = activeMembers[nextIndex];

    // Update team's last assigned index
    team.lastAssignedIndex = nextIndex;
    await team.save();

    // Update deal
    deal.salespersonUserId = assignee._id;
    deal.salesperson = assignee.name;
    deal.salesTeamId = team._id;
    await deal.save();

    return { message: `Assigned to ${assignee.name}` };
  }

  /**
   * Notify salesperson (placeholder - integrate with your notification system)
   */
  async notifySalesperson(action, deal) {
    // In a real implementation, this would send an email, push notification, etc.
    eventBus.emit('notification.send', {
      userId: deal.salespersonUserId,
      type: 'automation',
      title: 'Deal Update',
      message: `Automation triggered for deal: ${deal.title}`,
      dealId: deal._id
    });

    return { message: 'Notification sent' };
  }

  /**
   * Set a field on the deal
   */
  async setField(action, deal) {
    const { fieldName, fieldValue } = action;

    // Prevent setting sensitive fields
    const protectedFields = ['_id', 'createdAt', 'updatedAt'];
    if (protectedFields.includes(fieldName)) {
      throw new Error('Cannot modify protected field');
    }

    deal[fieldName] = fieldValue;
    await deal.save();

    return { message: `Set ${fieldName} to ${fieldValue}` };
  }
}

module.exports = new AutomationEngine();
