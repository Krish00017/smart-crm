import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import { lostReasonsApi } from '../../services/api';
import toast from 'react-hot-toast';

export default function LostReasonsSettings() {
  const [editingReason, setEditingReason] = useState(null);
  const [name, setName] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['lostReasons'],
    queryFn: () => lostReasonsApi.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => lostReasonsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['lostReasons']);
      setName('');
      toast.success('Lost reason created');
    },
    onError: () => toast.error('Failed to create lost reason')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => lostReasonsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['lostReasons']);
      resetForm();
      toast.success('Lost reason updated');
    },
    onError: () => toast.error('Failed to update lost reason')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => lostReasonsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['lostReasons']);
      toast.success('Lost reason deleted');
    },
    onError: () => toast.error('Failed to delete lost reason')
  });

  const resetForm = () => {
    setEditingReason(null);
    setName('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingReason) {
      updateMutation.mutate({ id: editingReason._id, data: { name } });
    } else {
      createMutation.mutate({ name });
    }
  };

  const startEdit = (reason) => {
    setEditingReason(reason);
    setName(reason.name);
  };

  const reasons = data?.data?.lostReasons || [];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Lost Reasons</h2>
        <p className="text-gray-500">Track why deals are lost to improve your sales process</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-4">
        <div className="flex gap-4">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input flex-1"
            placeholder="e.g., Price too high"
            required
          />
          <div className="flex gap-2">
            {editingReason && (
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
              {editingReason ? 'Update' : 'Add Reason'}
            </button>
          </div>
        </div>
      </form>

      {/* Reasons list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : reasons.length > 0 ? (
        <div className="card divide-y divide-gray-200">
          {reasons.map((reason) => (
            <div key={reason._id} className="flex items-center justify-between p-4">
              <span className="font-medium text-gray-900">{reason.name}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startEdit(reason)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(reason._id)}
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
          No lost reasons yet. Create your first one above.
        </div>
      )}
    </div>
  );
}
