import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail, Loader2, CheckCircle, XCircle, Send } from 'lucide-react';
import { emailApi } from '../../services/api';
import toast from 'react-hot-toast';

export default function EmailSettings() {
  const [form, setForm] = useState({
    host: '',
    port: 587,
    secure: false,
    user: '',
    password: '',
    fromName: '',
    fromEmail: '',
    replyTo: ''
  });
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['emailConfig'],
    queryFn: () => emailApi.getConfig()
  });

  useEffect(() => {
    if (data?.data?.config) {
      setForm({
        host: data.data.config.host || '',
        port: data.data.config.port || 587,
        secure: data.data.config.secure || false,
        user: data.data.config.user || '',
        password: data.data.config.password || '',
        fromName: data.data.config.fromName || '',
        fromEmail: data.data.config.fromEmail || '',
        replyTo: data.data.config.replyTo || ''
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (data) => emailApi.saveConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['emailConfig']);
      toast.success('Email configuration saved');
    },
    onError: () => toast.error('Failed to save configuration')
  });

  const testMutation = useMutation({
    mutationFn: (data) => emailApi.testConfig(data),
    onSuccess: () => {
      toast.success('SMTP connection successful!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Connection failed');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  const handleTest = () => {
    // For testing, we need the actual password
    if (form.password === '********') {
      toast.error('Please enter the actual password to test');
      return;
    }
    testMutation.mutate(form);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const config = data?.data?.config;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Email Configuration</h2>
        <p className="text-gray-500">Configure SMTP settings for sending emails from deals</p>
      </div>

      {/* Status */}
      {config && (
        <div className={`flex items-center gap-2 p-4 rounded-lg ${
          config.lastTestSuccess ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'
        }`}>
          {config.lastTestSuccess ? (
            <>
              <CheckCircle size={18} />
              <span>Email is configured and working</span>
            </>
          ) : (
            <>
              <XCircle size={18} />
              <span>Email configuration needs testing</span>
            </>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {/* SMTP Settings */}
        <div>
          <h3 className="font-medium text-gray-900 mb-4">SMTP Server</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                SMTP Host
              </label>
              <input
                type="text"
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                className="input"
                placeholder="smtp.gmail.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Port
              </label>
              <input
                type="number"
                value={form.port}
                onChange={(e) => setForm({ ...form, port: parseInt(e.target.value) })}
                className="input"
                placeholder="587"
                required
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.secure}
                onChange={(e) => setForm({ ...form, secure: e.target.checked })}
                className="rounded border-gray-300 text-primary-600"
              />
              <span className="text-sm text-gray-700">Use SSL/TLS (port 465)</span>
            </label>
          </div>
        </div>

        {/* Authentication */}
        <div>
          <h3 className="font-medium text-gray-900 mb-4">Authentication</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <input
                type="text"
                value={form.user}
                onChange={(e) => setForm({ ...form, user: e.target.value })}
                className="input"
                placeholder="your@email.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
        </div>

        {/* From Address */}
        <div>
          <h3 className="font-medium text-gray-900 mb-4">Sender Details</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                From Name
              </label>
              <input
                type="text"
                value={form.fromName}
                onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                className="input"
                placeholder="Smart CRM"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                From Email
              </label>
              <input
                type="email"
                value={form.fromEmail}
                onChange={(e) => setForm({ ...form, fromEmail: e.target.value })}
                className="input"
                placeholder="sales@company.com"
                required
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reply-To (optional)
            </label>
            <input
              type="email"
              value={form.replyTo}
              onChange={(e) => setForm({ ...form, replyTo: e.target.value })}
              className="input"
              placeholder="support@company.com"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={handleTest}
            disabled={testMutation.isPending || !form.host || !form.user}
            className="btn btn-secondary"
          >
            {testMutation.isPending && <Loader2 size={16} className="mr-2 animate-spin" />}
            <Send size={16} className="mr-2" />
            Test Connection
          </button>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="btn btn-primary"
          >
            {saveMutation.isPending && <Loader2 size={16} className="mr-2 animate-spin" />}
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
