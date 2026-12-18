import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Loader2, Star, RefreshCw } from 'lucide-react';
import { scoringApi } from '../../services/api';
import toast from 'react-hot-toast';

const operators = [
  { value: 'is', label: 'is' },
  { value: 'is_not', label: 'is not' },
  { value: 'contains', label: 'contains' },
  { value: 'more_than', label: 'more than' },
  { value: 'less_than', label: 'less than' },
  { value: 'is_filled', label: 'is filled' },
  { value: 'is_empty', label: 'is empty' }
];

export default function ScoringSettings() {
  const [editingRule, setEditingRule] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    field: 'value',
    operator: 'more_than',
    value: '',
    points: 10
  });
  const queryClient = useQueryClient();

  const { data: rulesData, isLoading } = useQuery({
    queryKey: ['scoringRules'],
    queryFn: () => scoringApi.listRules()
  });

  const { data: fieldsData } = useQuery({
    queryKey: ['scoringFields'],
    queryFn: () => scoringApi.getFields()
  });

  const createMutation = useMutation({
    mutationFn: (data) => scoringApi.createRule(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['scoringRules']);
      resetForm();
      toast.success('Scoring rule created');
    },
    onError: () => toast.error('Failed to create rule')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => scoringApi.updateRule(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['scoringRules']);
      resetForm();
      toast.success('Scoring rule updated');
    },
    onError: () => toast.error('Failed to update rule')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => scoringApi.deleteRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['scoringRules']);
      toast.success('Scoring rule deleted');
    },
    onError: () => toast.error('Failed to delete rule')
  });

  const recalculateMutation = useMutation({
    mutationFn: () => scoringApi.recalculate(),
    onSuccess: (response) => {
      toast.success(`Recalculated scores for ${response.data.dealsProcessed} deals`);
    },
    onError: () => toast.error('Failed to recalculate')
  });

  const resetForm = () => {
    setEditingRule(null);
    setShowForm(false);
    setForm({
      name: '',
      field: 'value',
      operator: 'more_than',
      value: '',
      points: 10
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingRule) {
      updateMutation.mutate({ id: editingRule._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const startEdit = (rule) => {
    setEditingRule(rule);
    setForm({
      name: rule.name,
      field: rule.field,
      operator: rule.operator,
      value: rule.value || '',
      points: rule.points
    });
    setShowForm(true);
  };

  const rules = rulesData?.data?.rules || [];
  const fields = fieldsData?.data?.fields || [];

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Lead Scoring</h2>
          <p className="text-gray-500">Configure rules to score your leads and deals</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => recalculateMutation.mutate()}
            disabled={recalculateMutation.isPending}
            className="btn btn-secondary"
          >
            <RefreshCw size={16} className={recalculateMutation.isPending ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            <Plus size={18} className="mr-1" />
            Add Rule
          </button>
        </div>
      </div>

      {/* Rules list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : rules.length > 0 ? (
        <div className="card divide-y divide-gray-200">
          {rules.map((rule) => (
            <div key={rule._id} className="flex items-center justify-between p-4">
              <div>
                <div className="flex items-center gap-2">
                  <Star size={16} className="text-yellow-500" />
                  <span className="font-medium text-gray-900">{rule.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    rule.points > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {rule.points > 0 ? '+' : ''}{rule.points} pts
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  When <span className="font-medium">{rule.field}</span> {rule.operator.replace('_', ' ')} {rule.value && `"${rule.value}"`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startEdit(rule)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(rule._id)}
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
        <div className="card p-8 text-center">
          <Star className="mx-auto text-gray-300" size={48} />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No scoring rules</h3>
          <p className="mt-2 text-gray-500">Add rules to automatically score your deals</p>
        </div>
      )}

      {/* Rule form modal */}
      {showForm && (
        <div className="modal-backdrop" onClick={resetForm}>
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {editingRule ? 'Edit Scoring Rule' : 'New Scoring Rule'}
              </h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rule Name
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input"
                    placeholder="e.g., High value deal"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Field
                    </label>
                    <select
                      value={form.field}
                      onChange={(e) => setForm({ ...form, field: e.target.value })}
                      className="input"
                    >
                      {fields.map((field) => (
                        <option key={field.key} value={field.key}>{field.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Operator
                    </label>
                    <select
                      value={form.operator}
                      onChange={(e) => setForm({ ...form, operator: e.target.value })}
                      className="input"
                    >
                      {operators.map((op) => (
                        <option key={op.value} value={op.value}>{op.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {!['is_filled', 'is_empty'].includes(form.operator) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Value
                    </label>
                    <input
                      type="text"
                      value={form.value}
                      onChange={(e) => setForm({ ...form, value: e.target.value })}
                      className="input"
                      placeholder="Enter value..."
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Points
                  </label>
                  <input
                    type="number"
                    value={form.points}
                    onChange={(e) => setForm({ ...form, points: parseInt(e.target.value) || 0 })}
                    className="input"
                    placeholder="10"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">Use negative points to deduct</p>
                </div>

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
                    {editingRule ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
