import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, GripVertical, Loader2, Trophy, XCircle } from 'lucide-react';
import { stagesApi } from '../../services/api';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const presetColors = [
  '#6B7280', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#EF4444'
];

export default function StagesSettings() {
  const [editingStage, setEditingStage] = useState(null);
  const [form, setForm] = useState({
    name: '',
    color: '#3B82F6',
    probability: 0,
    dealType: 'both'
  });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['stages'],
    queryFn: () => stagesApi.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => stagesApi.create({ ...data, type: 'active' }),
    onSuccess: () => {
      queryClient.invalidateQueries(['stages']);
      resetForm();
      toast.success('Stage created');
    },
    onError: () => toast.error('Failed to create stage')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => stagesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['stages']);
      resetForm();
      toast.success('Stage updated');
    },
    onError: () => toast.error('Failed to update stage')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => stagesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['stages']);
      toast.success('Stage deleted');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete stage');
    }
  });

  const resetForm = () => {
    setEditingStage(null);
    setForm({ name: '', color: '#3B82F6', probability: 0, dealType: 'both' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingStage) {
      updateMutation.mutate({ id: editingStage._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const startEdit = (stage) => {
    setEditingStage(stage);
    setForm({
      name: stage.name,
      color: stage.color,
      probability: stage.probability || 0,
      dealType: stage.dealType || 'both'
    });
  };

  const stages = data?.data?.stages || [];
  const activeStages = stages.filter(s => s.type === 'active');
  const wonStage = stages.find(s => s.type === 'won');
  const lostStage = stages.find(s => s.type === 'lost');

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Pipeline Stages</h2>
        <p className="text-gray-500">Configure your sales pipeline stages</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stage Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input"
              placeholder="e.g., Proposal Sent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Win Probability (%)
            </label>
            <input
              type="number"
              value={form.probability}
              onChange={(e) => setForm({ ...form, probability: parseInt(e.target.value) || 0 })}
              className="input"
              min="0"
              max="100"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Color
            </label>
            <div className="flex gap-2">
              {presetColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  className={`w-8 h-8 rounded-lg border-2 ${
                    form.color === color ? 'border-gray-900' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Apply To
            </label>
            <select
              value={form.dealType}
              onChange={(e) => setForm({ ...form, dealType: e.target.value })}
              className="input"
            >
              <option value="both">Both Leads & Opportunities</option>
              <option value="lead">Leads Only</option>
              <option value="opportunity">Opportunities Only</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          {editingStage && (
            <button type="button" onClick={resetForm} className="btn btn-secondary">
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="btn btn-primary"
          >
            {(createMutation.isPending || updateMutation.isPending) && (
              <Loader2 size={16} className="mr-2 animate-spin" />
            )}
            {editingStage ? 'Update Stage' : 'Add Stage'}
          </button>
        </div>
      </form>

      {/* Stages list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active stages */}
          <div className="card divide-y divide-gray-200">
            {activeStages.map((stage) => (
              <div key={stage._id} className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <GripVertical size={18} className="text-gray-400 cursor-grab" />
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: stage.color }}
                  />
                  <span className="font-medium text-gray-900">{stage.name}</span>
                  <span className="text-sm text-gray-500">{stage.probability}%</span>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                    {stage.dealType === 'both' ? 'All' : stage.dealType}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => startEdit(stage)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(stage._id)}
                    disabled={deleteMutation.isPending}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Won/Lost stages (read-only) */}
          <div className="card divide-y divide-gray-200">
            {wonStage && (
              <div className="flex items-center justify-between p-4 bg-green-50">
                <div className="flex items-center gap-3">
                  <Trophy size={18} className="text-green-600" />
                  <span className="font-medium text-green-800">{wonStage.name}</span>
                  <span className="text-xs text-green-600">System stage - cannot be modified</span>
                </div>
              </div>
            )}
            {lostStage && (
              <div className="flex items-center justify-between p-4 bg-red-50">
                <div className="flex items-center gap-3">
                  <XCircle size={18} className="text-red-600" />
                  <span className="font-medium text-red-800">{lostStage.name}</span>
                  <span className="text-xs text-red-600">System stage - cannot be modified</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
