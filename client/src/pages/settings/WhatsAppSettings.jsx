import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { whatsappApi } from '../../services/api';
import { 
  MessageCircle, 
  QrCode, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  CheckCircle,
  XCircle,
  Smartphone,
  Send,
  Clock
} from 'lucide-react';

export default function WhatsAppSettings() {
  const queryClient = useQueryClient();
  const [polling, setPolling] = useState(false);

  // Get WhatsApp status
  const { data: statusData, isLoading, refetch } = useQuery({
    queryKey: ['whatsapp-status'],
    queryFn: () => whatsappApi.getStatus().then(res => res.data),
    refetchInterval: polling ? 2000 : false // Poll every 2 seconds when connecting
  });

  // Get message log
  const { data: logData } = useQuery({
    queryKey: ['whatsapp-log'],
    queryFn: () => whatsappApi.getLog().then(res => res.data),
    refetchInterval: 10000
  });

  const status = statusData?.status || 'disconnected';
  const qrCode = statusData?.qrCode;
  const connectedNumber = statusData?.connectedNumber;

  // Start polling when connecting
  useEffect(() => {
    if (status === 'connecting') {
      setPolling(true);
    } else {
      setPolling(false);
    }
  }, [status]);

  // Connect mutation
  const connectMutation = useMutation({
    mutationFn: () => whatsappApi.connect(),
    onSuccess: () => {
      setPolling(true);
      refetch();
    },
    onError: (error) => {
      alert(error.response?.data?.message || 'Failed to connect');
    }
  });

  // Disconnect mutation
  const disconnectMutation = useMutation({
    mutationFn: () => whatsappApi.disconnect(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-status'] });
    },
    onError: (error) => {
      alert(error.response?.data?.message || 'Failed to disconnect');
    }
  });

  const handleConnect = () => {
    connectMutation.mutate();
  };

  const handleDisconnect = () => {
    if (confirm('Are you sure you want to disconnect WhatsApp?')) {
      disconnectMutation.mutate();
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'connected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
            <CheckCircle className="w-4 h-4" />
            Connected
          </span>
        );
      case 'connecting':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
            <RefreshCw className="w-4 h-4 animate-spin" />
            Connecting...
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
            <XCircle className="w-4 h-4" />
            Disconnected
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">WhatsApp Integration</h2>
            <p className="text-sm text-gray-500">Connect your WhatsApp to send messages from CRM</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      {/* Connection Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-base font-medium text-gray-900 mb-4">Connection Status</h3>
        
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : status === 'connected' ? (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Smartphone className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="font-medium text-green-900">WhatsApp Connected</p>
                <p className="text-sm text-green-700">
                  Number: +{connectedNumber}
                </p>
              </div>
            </div>
            
            <p className="text-sm text-gray-600">
              You can now send WhatsApp messages from deals and contacts. Messages will be sent from the connected number.
            </p>

            <button
              onClick={handleDisconnect}
              disabled={disconnectMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
            >
              {disconnectMutation.isPending ? 'Disconnecting...' : 'Disconnect WhatsApp'}
            </button>
          </div>
        ) : status === 'connecting' && qrCode ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-4 p-6 bg-gray-50 rounded-lg">
              <QrCode className="w-8 h-8 text-gray-400" />
              <div className="text-center">
                <p className="font-medium text-gray-900 mb-2">Scan QR Code with WhatsApp</p>
                <p className="text-sm text-gray-600 mb-4">
                  Open WhatsApp on your phone → Menu → Linked Devices → Link a Device
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64" />
              </div>
              <p className="text-xs text-gray-500">QR code refreshes automatically</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <WifiOff className="w-6 h-6 text-gray-400" />
              </div>
              <div>
                <p className="font-medium text-gray-900">WhatsApp Not Connected</p>
                <p className="text-sm text-gray-600">
                  Connect your WhatsApp to start sending messages
                </p>
              </div>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">How it works:</h4>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Click "Connect WhatsApp" below</li>
                <li>Scan the QR code with your phone's WhatsApp</li>
                <li>Once connected, you can send messages from any deal or contact</li>
              </ol>
            </div>

            <button
              onClick={handleConnect}
              disabled={connectMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
            >
              {connectMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Wifi className="w-4 h-4" />
                  Connect WhatsApp
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Features Info */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-base font-medium text-gray-900 mb-4">Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Send className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Send from Deals</p>
              <p className="text-sm text-gray-600">Send messages directly from deal pages</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <MessageCircle className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Templates</p>
              <p className="text-sm text-gray-600">Use templates with merge fields like {'{{contact_name}}'}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Clock className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Activity Notifications</p>
              <p className="text-sm text-gray-600">Send reminders and notifications via WhatsApp</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-4 h-4 text-orange-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900">Message History</p>
              <p className="text-sm text-gray-600">All messages logged on deal timeline</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Messages */}
      {logData?.messages && logData.messages.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-base font-medium text-gray-900 mb-4">Recent Messages</h3>
          <div className="space-y-3">
            {logData.messages.slice(0, 10).map((msg, index) => (
              <div key={msg.id || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${
                    msg.status === 'sent' ? 'bg-green-500' : 
                    msg.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">+{msg.phone}</p>
                    <p className="text-xs text-gray-500 truncate max-w-xs">{msg.message}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">
                    {new Date(msg.sentAt).toLocaleTimeString()}
                  </p>
                  <p className={`text-xs ${
                    msg.status === 'sent' ? 'text-green-600' : 
                    msg.status === 'failed' ? 'text-red-600' : 'text-yellow-600'
                  }`}>
                    {msg.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Warning */}
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h4 className="font-medium text-yellow-800 mb-1">Important Notes</h4>
        <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside">
          <li>This uses unofficial WhatsApp Web library (Baileys)</li>
          <li>Avoid sending bulk/spam messages to prevent account ban</li>
          <li>Only message contacts who have opted in</li>
          <li>Keep your phone connected to internet for WhatsApp to work</li>
        </ul>
      </div>
    </div>
  );
}
