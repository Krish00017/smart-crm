// Deal types
const DEAL_TYPES = {
  LEAD: 'lead',
  OPPORTUNITY: 'opportunity'
};

// Deal priorities
const PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high'
};

// Activity types (fixed)
const ACTIVITY_TYPES = {
  CALL: 'call',
  EMAIL: 'email',
  MEETING: 'meeting',
  TASK: 'task',
  FOLLOW_UP: 'follow_up',
  NOTE: 'note'
};

// Activity statuses
const ACTIVITY_STATUSES = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

// Stage types
const STAGE_TYPES = {
  ACTIVE: 'active',
  WON: 'won',
  LOST: 'lost'
};

// Template channels
const TEMPLATE_CHANNELS = {
  EMAIL: 'email',
  WHATSAPP: 'whatsapp'
};

// Template categories
const TEMPLATE_CATEGORIES = {
  GENERAL: 'general',
  FOLLOW_UP: 'follow_up',
  WELCOME: 'welcome',
  QUOTATION: 'quotation',
  WON: 'won',
  LOST: 'lost'
};

// Automation trigger types
const AUTOMATION_TRIGGERS = {
  DEAL_CREATED: 'deal_created',
  STAGE_CHANGED: 'stage_changed',
  NO_ACTIVITY: 'no_activity',
  FIELD_CHANGED: 'field_changed'
};

// Automation action types
const AUTOMATION_ACTIONS = {
  PLAN_ACTIVITY: 'plan_activity',
  ASSIGN_ROUND_ROBIN: 'assign_round_robin',
  NOTIFY_SALESPERSON: 'notify_salesperson',
  SET_FIELD: 'set_field'
};

// Automation condition operators
const CONDITION_OPERATORS = {
  IS: 'is',
  IS_NOT: 'is_not',
  CONTAINS: 'contains',
  MORE_THAN: 'more_than',
  LESS_THAN: 'less_than',
  AT_LEAST: 'at_least',
  AT_MOST: 'at_most',
  IS_FILLED: 'is_filled',
  IS_EMPTY: 'is_empty'
};

// Scoring condition operators
const SCORING_OPERATORS = {
  IS: 'is',
  IS_NOT: 'is_not',
  CONTAINS: 'contains',
  MORE_THAN: 'more_than',
  LESS_THAN: 'less_than',
  IS_FILLED: 'is_filled',
  IS_EMPTY: 'is_empty'
};

// Lead inbox modes
const LEAD_INBOX_MODES = {
  OFF: 'off',
  REVIEW: 'review',
  AUTO: 'auto'
};

// Lead inbox statuses
const LEAD_INBOX_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DISMISSED: 'dismissed'
};

// User roles
const USER_ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  SALESPERSON: 'salesperson'
};

// Timeline event types
const TIMELINE_EVENTS = {
  DEAL_CREATED: 'deal_created',
  STAGE_CHANGED: 'stage_changed',
  DEAL_WON: 'deal_won',
  DEAL_LOST: 'deal_lost',
  ACTIVITY_LOGGED: 'activity_logged',
  ACTIVITY_COMPLETED: 'activity_completed',
  NOTE_ADDED: 'note_added',
  EMAIL_SENT: 'email_sent',
  WHATSAPP_SENT: 'whatsapp_sent',
  FIELD_CHANGED: 'field_changed',
  DEAL_CONVERTED: 'deal_converted',
  DEAL_ASSIGNED: 'deal_assigned'
};

// Merge field placeholders
const MERGE_FIELDS = [
  { key: 'contact_name', label: 'Contact Name' },
  { key: 'company_name', label: 'Company Name' },
  { key: 'deal.title', label: 'Deal Title' },
  { key: 'deal.value', label: 'Deal Value' },
  { key: 'deal.stage', label: 'Deal Stage' },
  { key: 'deal.expected_close_date', label: 'Expected Close Date' },
  { key: 'deal.source', label: 'Source' },
  { key: 'deal.phone', label: 'Phone' },
  { key: 'deal.notes', label: 'Notes' },
  { key: 'salesperson', label: 'Salesperson Name' }
];

module.exports = {
  DEAL_TYPES,
  PRIORITIES,
  ACTIVITY_TYPES,
  ACTIVITY_STATUSES,
  STAGE_TYPES,
  TEMPLATE_CHANNELS,
  TEMPLATE_CATEGORIES,
  AUTOMATION_TRIGGERS,
  AUTOMATION_ACTIONS,
  CONDITION_OPERATORS,
  SCORING_OPERATORS,
  LEAD_INBOX_MODES,
  LEAD_INBOX_STATUSES,
  USER_ROLES,
  TIMELINE_EVENTS,
  MERGE_FIELDS
};
