// Export all models from a single entry point
module.exports = {
  User: require('./User'),
  Contact: require('./Contact'),
  Deal: require('./Deal'),
  Activity: require('./Activity'),
  Stage: require('./Stage'),
  Tag: require('./Tag'),
  Team: require('./Team'),
  LostReason: require('./LostReason'),
  Template: require('./Template'),
  AutomationRule: require('./AutomationRule'),
  AutomationLog: require('./AutomationLog'),
  ScoringRule: require('./ScoringRule'),
  LeadInbox: require('./LeadInbox'),
  LeadChannel: require('./LeadChannel'),
  Timeline: require('./Timeline'),
  EmailConfig: require('./EmailConfig'),
  SentEmail: require('./SentEmail'),
  WhatsAppMessage: require('./WhatsAppMessage')
};
