import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Eye, Mail, MessageSquare, Loader2 } from 'lucide-react';
import { templatesApi } from '../../services/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const channels = [
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'whatsapp', label: 'WhatsApp', icon: MessageSquare }
];

const categories = [
  { value: 'general', label: 'General' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'welcome', label: 'Welcome' },
  { value: 'quotation', label: 'Quotation' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' }
];

export default function TemplatesSettings() {
  const [selectedChannel, setSelectedChannel] = useState('email');
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [form, setForm] = useState({
    name: '',
    channel: 'email',
    category: 'general',
    subject: '',
    body: '',
    isActive: true
  });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['templates', selectedChannel],
    queryFn: () => templatesApi.list({ channel: selectedChannel })
  });

  const { data: previewData } = useQuery({
    queryKey: ['templatePreview', previewTemplate],
    queryFn: () => templatesApi.getPreview(previewTemplate),
    enabled: !!previewTemplate
  });

  const createMutation = useMutation({
    mutationFn: (data) => templatesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['templates']);
      resetForm();
      toast.success('Template created');
    },
    onError: () => toast.error('Failed to create template')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => templatesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['templates']);
      resetForm();
      toast.success('Template updated');
    },
    onError: () => toast.error('Failed to update template')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => templatesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['templates']);
      toast.success('Template deleted');
    },
    onError: () => toast.error('Failed to delete template')
  });

  const resetForm = () => {
    setEditingTemplate(null);
    setShowForm(false);
    setForm({
      name: '',
      channel: selectedChannel,
      category: 'general',
      subject: '',
      body: '',
      isActive: true
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const startEdit = (template) => {
    setEditingTemplate(template);
    setForm({
      name: template.name,
      channel: template.channel,
      category: template.category,
      subject: template.subject || '',
      body: template.body,
      isActive: template.isActive
    });
    setShowForm(true);
  };

  const templates = data?.data?.templates || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Templates</h2>
          <p className="text-gray-500">Email and WhatsApp message templates</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn btn-primary"
        >
          <Plus size={18} className="mr-1" />
          New Template
        </button>
      </div>

      {/* Channel tabs */}
      <div className="flex border-b border-gray-200">
        {channels.map((channel) => (
          <button
            key={channel.value}
            onClick={() => setSelectedChannel(channel.value)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px',
              selectedChannel === channel.value
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            <channel.icon size={16} />
            {channel.label}
          </button>
        ))}
      </div>

      {/* Templates list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : templates.length > 0 ? (
        <div className="card divide-y divide-gray-200">
          {templates.map((template) => (
            <div key={template._id} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{template.name}</span>
                  {!template.isActive && (
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                  <span className="capitalize">{template.category.replace('_', ' ')}</span>
                  {template.subject && (
                    <>
                      <span>•</span>
                      <span className="truncate max-w-xs">{template.subject}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewTemplate(template._id)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Eye size={16} />
                </button>
                <button
                  onClick={() => startEdit(template)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(template._id)}
                  disabled={deleteMutation.isPending}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center text-gray-500">
          No {selectedChannel} templates yet.
        </div>
      )}

      {/* Template form modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={resetForm}>
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {editingTemplate ? 'Edit Template' : 'New Template'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input"
                      placeholder="Template name"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="input"
                    >
                      {categories.map((cat) => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {form.channel === 'email' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="input"
                      placeholder="Email subject line"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message Body
                  </label>
                  <textarea
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    className="input min-h-[200px]"
                    placeholder="Use {{contact_name}}, {{deal.title}}, {{deal.value}}, etc."
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Available: {'{'}{'{'} contact_name {'}'}{'}'}, {'{'}{'{'} company_name {'}'}{'}'}, {'{'}{'{'} deal.title {'}'}{'}'}, {'{'}{'{'} deal.value {'}'}{'}'}, {'{'}{'{'} deal.stage {'}'}{'}'}, {'{'}{'{'} salesperson {'}'}{'}'}
                  </p>
                </div>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-gray-300 text-primary-600"
                  />
                  <span className="text-sm text-gray-700">Active</span>
                </label>

                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={resetForm} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary"
                  >
                    {(createMutation.isPending || updateMutation.isPending) && (
                      <Loader2 size={16} className="mr-2 animate-spin" />
                    )}
                    {editingTemplate ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Preview modal */}
      {previewTemplate && (
        <div className="modal-backdrop" onClick={() => setPreviewTemplate(null)}>
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Template Preview</h3>
              {previewData?.data && (
                <div className="space-y-4">
                  {previewData.data.subject && (
                    <div>
                      <label className="text-sm font-medium text-gray-500">Subject</label>
                      <p className="mt-1 text-gray-900">{previewData.data.subject}</p>
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium text-gray-500">Body</label>
                    <div
                      className="mt-1 p-4 bg-gray-50 rounded-lg prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: previewData.data.body }}
                    />
                  </div>
                </div>
              )}
              <div className="flex justify-end mt-4">
                <button onClick={() => setPreviewTemplate(null)} className="btn btn-secondary">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
