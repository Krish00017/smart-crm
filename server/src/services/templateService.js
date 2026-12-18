const Template = require('../models/Template');
const { MERGE_FIELDS } = require('../config/constants');

class TemplateService {
  /**
   * Create a new template
   */
  async create(templateData, user) {
    const template = new Template({
      ...templateData,
      createdBy: user._id
    });
    await template.save();
    return template;
  }

  /**
   * Update a template
   */
  async update(templateId, updates) {
    const template = await Template.findByIdAndUpdate(
      templateId,
      updates,
      { new: true, runValidators: true }
    );
    
    if (!template) {
      throw new Error('Template not found');
    }
    
    return template;
  }

  /**
   * Delete a template
   */
  async delete(templateId) {
    const template = await Template.findByIdAndDelete(templateId);
    if (!template) {
      throw new Error('Template not found');
    }
    return template;
  }

  /**
   * Get template by ID
   */
  async getById(templateId) {
    return Template.findById(templateId);
  }

  /**
   * List templates with filters
   */
  async list(filters = {}) {
    const query = {};

    if (filters.channel) {
      query.channel = filters.channel;
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.isActive !== undefined) {
      query.isActive = filters.isActive;
    }
    if (filters.search) {
      query.name = { $regex: filters.search, $options: 'i' };
    }

    return Template.find(query)
      .populate('createdBy', 'name')
      .sort({ name: 1 });
  }

  /**
   * Add attachment to template
   */
  async addAttachment(templateId, attachmentData) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    template.attachments.push(attachmentData);
    await template.save();
    return template;
  }

  /**
   * Remove attachment from template
   */
  async removeAttachment(templateId, attachmentId) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    template.attachments = template.attachments.filter(
      a => a._id.toString() !== attachmentId
    );
    await template.save();
    return template;
  }

  /**
   * Render template with deal data
   */
  async render(templateId, dealData) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    return this.renderWithContext(template, dealData);
  }

  /**
   * Render template with context
   */
  renderWithContext(template, context) {
    // Build context from deal data
    const mergeContext = {
      contact_name: context.contactName || '',
      company_name: context.companyName || '',
      'deal.title': context.title || '',
      'deal.value': context.value?.toLocaleString() || '0',
      'deal.stage': context.stageName || '',
      'deal.expected_close_date': context.expectedCloseDate 
        ? new Date(context.expectedCloseDate).toLocaleDateString() 
        : '',
      'deal.source': context.source || '',
      'deal.phone': context.phone || '',
      'deal.notes': context.notes || '',
      salesperson: context.salesperson || ''
    };

    // Replace placeholders (allow-list approach)
    let renderedSubject = template.subject || '';
    let renderedBody = template.body || '';

    for (const field of MERGE_FIELDS) {
      const placeholder = `{{${field.key}}}`;
      const value = mergeContext[field.key] || '';
      renderedSubject = renderedSubject.replace(new RegExp(this.escapeRegex(placeholder), 'g'), value);
      renderedBody = renderedBody.replace(new RegExp(this.escapeRegex(placeholder), 'g'), value);
    }

    return {
      subject: renderedSubject,
      body: renderedBody,
      attachments: template.attachments
    };
  }

  /**
   * Get preview with sample data
   */
  async getPreview(templateId) {
    const template = await Template.findById(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Sample data
    const sampleData = {
      contactName: 'John Doe',
      companyName: 'Acme Corporation',
      title: 'Enterprise Software License',
      value: 50000,
      stageName: 'Proposal',
      expectedCloseDate: new Date(),
      source: 'Website',
      phone: '+91 98765 43210',
      notes: 'Interested in annual subscription',
      salesperson: 'Jane Smith'
    };

    return this.renderWithContext(template, sampleData);
  }

  /**
   * Get available merge fields
   */
  getMergeFields() {
    return MERGE_FIELDS;
  }

  /**
   * Escape special regex characters
   */
  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

module.exports = new TemplateService();
