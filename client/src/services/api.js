import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data)
};

// Users
export const usersApi = {
  list: (params) => api.get('/users', { params }),
  getSalespeople: () => api.get('/users/salespeople'),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`)
};

// Deals
export const dealsApi = {
  list: (params) => api.get('/deals', { params }),
  getPipeline: (params) => api.get('/deals/pipeline', { params }),
  getById: (id) => api.get(`/deals/${id}`),
  create: (data) => api.post('/deals', data),
  update: (id, data) => api.put(`/deals/${id}`, data),
  delete: (id) => api.delete(`/deals/${id}`),
  transition: (id, data) => api.post(`/deals/${id}/transition`, data),
  convert: (id) => api.post(`/deals/${id}/convert`),
  restore: (id) => api.post(`/deals/${id}/restore`),
  follow: (id) => api.post(`/deals/${id}/follow`),
  checkActiveLead: (contactId) => api.get('/deals/check-active-lead', { params: { contactId } }),
  checkDuplicate: (params) => api.get('/deals/duplicate-check', { params })
};

// Activities
export const activitiesApi = {
  list: (params) => api.get('/activities', { params }),
  getCounts: () => api.get('/activities/counts'),
  getById: (id) => api.get(`/activities/${id}`),
  create: (data) => api.post('/activities', data),
  update: (id, data) => api.put(`/activities/${id}`, data),
  delete: (id) => api.delete(`/activities/${id}`),
  complete: (id, data) => api.post(`/activities/${id}/complete`, data),
  reschedule: (id, data) => api.post(`/activities/${id}/reschedule`, data),
  cancel: (id) => api.post(`/activities/${id}/cancel`)
};

// Contacts
export const contactsApi = {
  list: (params) => api.get('/contacts', { params }),
  search: (q) => api.get('/contacts/search', { params: { q } }),
  withoutLeads: (params) => api.get('/contacts/without-leads', { params }),
  match: (params) => api.get('/contacts/match', { params }),
  getById: (id) => api.get(`/contacts/${id}`),
  create: (data) => api.post('/contacts', data),
  update: (id, data) => api.put(`/contacts/${id}`, data),
  delete: (id) => api.delete(`/contacts/${id}`)
};

// Stages
export const stagesApi = {
  list: (params) => api.get('/stages', { params }),
  getById: (id) => api.get(`/stages/${id}`),
  create: (data) => api.post('/stages', data),
  update: (id, data) => api.put(`/stages/${id}`, data),
  delete: (id) => api.delete(`/stages/${id}`),
  reorder: (stageIds) => api.put('/stages/reorder', { stageIds }),
  addTask: (id, data) => api.post(`/stages/${id}/tasks`, data),
  removeTask: (id, taskId) => api.delete(`/stages/${id}/tasks/${taskId}`)
};

// Tags
export const tagsApi = {
  list: (params) => api.get('/tags', { params }),
  create: (data) => api.post('/tags', data),
  update: (id, data) => api.put(`/tags/${id}`, data),
  delete: (id) => api.delete(`/tags/${id}`)
};

// Teams
export const teamsApi = {
  list: () => api.get('/teams'),
  getById: (id) => api.get(`/teams/${id}`),
  create: (data) => api.post('/teams', data),
  update: (id, data) => api.put(`/teams/${id}`, data),
  delete: (id) => api.delete(`/teams/${id}`),
  addMember: (id, userId) => api.post(`/teams/${id}/members`, { userId }),
  removeMember: (id, userId) => api.delete(`/teams/${id}/members/${userId}`)
};

// Lost Reasons
export const lostReasonsApi = {
  list: (params) => api.get('/lost-reasons', { params }),
  create: (data) => api.post('/lost-reasons', data),
  update: (id, data) => api.put(`/lost-reasons/${id}`, data),
  delete: (id) => api.delete(`/lost-reasons/${id}`)
};

// Templates
export const templatesApi = {
  list: (params) => api.get('/templates', { params }),
  getMergeFields: () => api.get('/templates/merge-fields'),
  getById: (id) => api.get(`/templates/${id}`),
  getPreview: (id) => api.get(`/templates/${id}/preview`),
  render: (id, dealId) => api.get(`/templates/${id}/render/${dealId}`),
  create: (data) => api.post('/templates', data),
  update: (id, data) => api.put(`/templates/${id}`, data),
  delete: (id) => api.delete(`/templates/${id}`),
  addAttachment: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/templates/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  removeAttachment: (id, attachmentId) => api.delete(`/templates/${id}/attachments/${attachmentId}`)
};

// Automation
export const automationApi = {
  listRules: (params) => api.get('/automation/rules', { params }),
  getRule: (id) => api.get(`/automation/rules/${id}`),
  createRule: (data) => api.post('/automation/rules', data),
  updateRule: (id, data) => api.put(`/automation/rules/${id}`, data),
  deleteRule: (id) => api.delete(`/automation/rules/${id}`),
  toggleRule: (id) => api.post(`/automation/rules/${id}/toggle`),
  getLogs: (params) => api.get('/automation/logs', { params })
};

// Scoring
export const scoringApi = {
  listRules: (params) => api.get('/scoring/rules', { params }),
  getRule: (id) => api.get(`/scoring/rules/${id}`),
  createRule: (data) => api.post('/scoring/rules', data),
  updateRule: (id, data) => api.put(`/scoring/rules/${id}`, data),
  deleteRule: (id) => api.delete(`/scoring/rules/${id}`),
  toggleRule: (id) => api.post(`/scoring/rules/${id}/toggle`),
  recalculate: () => api.post('/scoring/recalculate'),
  bulkScores: (dealIds) => api.post('/scoring/bulk', { dealIds }),
  getFields: () => api.get('/scoring/fields')
};

// Lead Inbox
export const leadInboxApi = {
  list: (params) => api.get('/lead-inbox', { params }),
  getPendingCount: () => api.get('/lead-inbox/pending-count'),
  accept: (id, data) => api.post(`/lead-inbox/${id}/accept`, data),
  dismiss: (id) => api.post(`/lead-inbox/${id}/dismiss`),
  restore: (id) => api.post(`/lead-inbox/${id}/restore`),
  getChannels: () => api.get('/lead-inbox/channels'),
  updateChannel: (channel, data) => api.put(`/lead-inbox/channels/${channel}`, data)
};

// Dashboard
export const dashboardApi = {
  getData: () => api.get('/dashboard')
};

// Reports
export const reportsApi = {
  getData: (period) => api.get('/reports', { params: { period } }),
  getDeals: (params) => api.get('/reports/deals', { params }),
  getPeriods: () => api.get('/reports/periods')
};

// My Day
export const myDayApi = {
  getData: (userId) => api.get('/my-day', { params: { userId } })
};

// Email
export const emailApi = {
  send: (data) => api.post('/email/send', data),
  sendWithTemplate: (data) => api.post('/email/send-with-template', data),
  getSent: (dealId, params) => api.get(`/email/sent/${dealId}`, { params }),
  getConfig: () => api.get('/email/config'),
  saveConfig: (data) => api.post('/email/config', data),
  testConfig: (data) => api.post('/email/test', data),
  getMergeFields: () => api.get('/email/merge-fields'),
  uploadAttachment: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/email/upload-attachment', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// Upload
export const uploadApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  uploadMultiple: (files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    return api.post('/upload/multiple', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  }
};

// WhatsApp
export const whatsappApi = {
  getStatus: () => api.get('/whatsapp/status'),
  connect: () => api.post('/whatsapp/connect'),
  disconnect: () => api.post('/whatsapp/disconnect'),
  send: (data) => api.post('/whatsapp/send', data),
  sendTemplate: (data) => api.post('/whatsapp/send-template', data),
  getMessages: (params) => api.get('/whatsapp/messages', { params }),
  getDealMessages: (dealId) => api.get(`/whatsapp/messages/deal/${dealId}`),
  checkNumber: (phone) => api.post('/whatsapp/check-number', { phone }),
  getTemplates: () => api.get('/whatsapp/templates'),
  getLog: () => api.get('/whatsapp/log')
};

export default api;
