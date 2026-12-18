import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Phone, MessageSquare, Loader2 } from 'lucide-react';
import { leadInboxApi, usersApi } from '../../services/api';
import toast from 'react-hot-toast';

const modes = [
  { value: 'off', label: 'Off', description: 'Do not capture leads from this channel' },
  { value: 'review', label: 'Review', description: 'Send to inbox for manual review' },
  { value: 'auto', label: 'Auto', description: 'Automatically create leads' }
];

const channelLabels = {
  'whatsapp_new_number': { name: 'New WhatsApp Numbers', icon: Phone },
  'whatsapp_contact_card': { name: 'Shared Contact Cards', icon: MessageSquare }
};

export default function LeadCaptureSettings() {
  const queryClient = useQueryClient();

  const { data: channelsData, isLoading: channelsLoading } = useQuery({
    queryKey: ['leadChannels'],
    queryFn: () => leadInboxApi.getChannels()
  });

  const { data: usersData } = useQuery({
    queryKey: ['salespeople'],
    queryFn: () => usersApi.getSalespeople()
  });

  const updateMutation = useMutation({
    mutationFn: ({ channel, data }) => leadInboxApi.updateChannel(channel, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['leadChannels']);
      toast.success('Settings updated');
    },
    onError: () => toast.error('Failed to update settings')
  });

  const channels = channelsData?.data?.channels || [];
  const users = usersData?.data?.users || [];

  if (channelsLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Lead Capture Settings</h2>
        <p className="text-gray-500">Configure how leads are captured from WhatsApp</p>
      </div>

      <div className="space-y-4">
        {channels.map((channel) => {
          const channelInfo = channelLabels[channel.channel] || { name: channel.channel, icon: Phone };
          const ChannelIcon = channelInfo.icon;

          return (
            <div key={channel.channel} className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <ChannelIcon size={20} className="text-gray-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{channelInfo.name}</h3>
                  <p className="text-sm text-gray-500">
                    {channel.channel === 'whatsapp_new_number'
                      ? 'Unknown numbers that message your WhatsApp'
                      : 'Contact cards shared by team members'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* Mode selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Capture Mode
                  </label>
                  <div className="space-y-2">
                    {modes.map((mode) => (
                      <label
                        key={mode.value}
                        className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      >
                        <input
                          type="radio"
                          name={`mode-${channel.channel}`}
                          value={mode.value}
                          checked={channel.mode === mode.value}
                          onChange={() => updateMutation.mutate({
                            channel: channel.channel,
                            data: { mode: mode.value }
                          })}
                          className="mt-1"
                        />
                        <div>
                          <p className="font-medium text-gray-900">{mode.label}</p>
                          <p className="text-sm text-gray-500">{mode.description}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Default owner */}
                {channel.mode === 'auto' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Default Owner
                    </label>
                    <select
                      value={channel.defaultOwnerId || ''}
                      onChange={(e) => updateMutation.mutate({
                        channel: channel.channel,
                        data: { defaultOwnerId: e.target.value || null }
                      })}
                      className="input"
                    >
                      <option value="">Use sender (for contact cards)</option>
                      {users.map((user) => (
                        <option key={user._id} value={user._id}>{user.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Skip known numbers */}
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={channel.skipKnownNumbers}
                    onChange={(e) => updateMutation.mutate({
                      channel: channel.channel,
                      data: { skipKnownNumbers: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-primary-600"
                  />
                  <span className="text-sm text-gray-700">
                    Skip contacts that already exist in the system
                  </span>
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
