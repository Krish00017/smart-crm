import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import { tagsApi } from '../../services/api';
import toast from 'react-hot-toast';

const presetColors = [
  '#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#6B7280'
];

export default function TagsSettings() {
  const [editingTag, setEditingTag] = useState(null);
  const [form, setForm] = useState({ name: '', color: '#3B82F6' });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['tags'],
    queryFn: () => tagsApi.list()
  });

  const createMutation = useMutation({
    mutationFn: (data) => tagsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      setForm({ name: '', color: '#3B82F6' });
      toast.success('Tag created');
    },
    onError: () => toast.error('Failed to create tag')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => tagsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      setEditingTag(null);
      toast.success('Tag updated');
    },
    onError: () => toast.error('Failed to update tag')
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => tagsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['tags']);
      toast.success('Tag deleted');
    },
    onError: () => toast.error('Failed to delete tag')
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingTag) {
      updateMutation.mutate({ id: editingTag._id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const startEdit = (tag) => {
    setEditingTag(tag);
    setForm({ name: tag.name, color: tag.color });
  };

  const cancelEdit = () => {
    setEditingTag(null);
    setForm({ name: '', color: '#3B82F6' });
  };

  const tags = data?.data?.tags || [];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Tags</h2>
        <p className="text-gray-500">Manage tags for deals and contacts</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-4">
        <div className="flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tag Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input"
              placeholder="e.g., Hot Lead"
              required
            />
          </div>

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

          <div className="flex gap-2">
            {editingTag && (
              <button
                type="button"
                onClick={cancelEdit}
                className="btn btn-secondary"
              >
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
              {editingTag ? 'Update' : 'Add Tag'}
            </button>
          </div>
        </div>
      </form>

      {/* Tags list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : tags.length > 0 ? (
        <div className="card divide-y divide-gray-200">
          {tags.map((tag) => (
            <div key={tag._id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                <span className="font-medium text-gray-900">{tag.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => startEdit(tag)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => deleteMutation.mutate(tag._id)}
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
          No tags yet. Create your first tag above.
        </div>
      )}
    </div>
  );
}
