import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { whatsappApi, templatesApi } from '../services/api';
import { 
  X, 
  Send, 
  MessageCircle, 
  FileText, 
  RefreshCw,
  CheckCircle,
  AlertCircle,
  ChevronDown
} from 'lucide-react';

export default function WhatsAppComposer({ 
  isOpen, 
  onClose, 
  deal, 
  contact,
  initialPhone = ''
}) {
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState(initialPhone);
  const [message, setMessage] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showTemplates, setShowTemplates] = useState(false);

  // Reset form when opened
  useEffect(() => {
    if (isOpen) {
      setPhone(initialPhone || deal?.phone || deal?.mobile || contact?.phone || contact?.mobile || '');
      setMessage('');
      setSelectedTemplate(null);
    }
  }, [isOpen, initialPhone, deal, contact]);

  // Get WhatsApp status
  const { data: statusData } = useQuery({
    queryKey: ['whatsapp-status'],
    queryFn: () => whatsappApi.getStatus().then(res => res.data),
    enabled: isOpen
  });

  // Get WhatsApp templates
  const { data: templatesData } = useQuery({
    queryKey: ['whatsapp-templates'],
    queryFn: () => whatsappApi.getTemplates().then(res => res.data),
    enabled: isOpen
  });

  const isConnected = statusData?.status === 'connected';
  const templates = templatesData?.templates || [];

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: (data) => {
      if (selectedTemplate) {
        return whatsappApi.sendTemplate({
          phone: data.phone,
          templateId: selectedTemplate._id,
          dealId: deal?._id,
          contactId: contact?._id || deal?.contactId
        });
      }
      return whatsappApi.send({
        phone: data.phone,
        message: data.message,
        dealId: deal?._id,
        contactId: contact?._id || deal?.contactId
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-messages'] });
      queryClient.invalidateQueries({ queryKey: ['deal', deal?._id] });
      onClose();
    }
  });

  // Render template preview with deal/contact data
  const renderTemplatePreview = (templateBody) => {
    let preview = templateBody;
    
    if (deal) {
      preview = preview.replace(/\{\{contact_name\}\}/gi, deal.contactName || '');
      preview = preview.replace(/\{\{company_name\}\}/gi, deal.companyName || '');
      preview = preview.replace(/\{\{deal\.title\}\}/gi, deal.title || '');
      preview = preview.replace(/\{\{deal\.value\}\}/gi, deal.value?.toLocaleString() || '');
    }
    
    if (contact) {
      preview = preview.replace(/\{\{contact_name\}\}/gi, contact.name || '');
      preview = preview.replace(/\{\{company_name\}\}/gi, contact.companyName || '');
    }
    
    return preview;
  };

  const handleTemplateSelect = (template) => {
    setSelectedTemplate(template);
    setMessage(renderTemplatePreview(template.body));
    setShowTemplates(false);
  };

  const handleSend = () => {
    if (!phone || (!message && !selectedTemplate)) return;
    
    sendMutation.mutate({ phone, message });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Send WhatsApp</h2>
              {deal && (
                <p className="text-sm text-gray-500">{deal.title}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Connection Status */}
          {!isConnected && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center gap-2 text-yellow-800">
                <AlertCircle className="w-5 h-5" />
                <p className="font-medium">WhatsApp Not Connected</p>
              </div>
              <p className="text-sm text-yellow-700 mt-1">
                Go to Settings → WhatsApp to connect your WhatsApp first.
              </p>
            </div>
          )}

          {/* Phone Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Indian numbers: 10 digits (91 prefix added automatically)
            </p>
          </div>

          {/* Template Selector */}
          {templates.length > 0 && (
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Template (optional)
              </label>
              <button
                type="button"
                onClick={() => setShowTemplates(!showTemplates)}
                className="w-full px-4 py-2 border rounded-lg text-left flex items-center justify-between hover:bg-gray-50"
              >
                <span className={selectedTemplate ? 'text-gray-900' : 'text-gray-500'}>
                  {selectedTemplate ? selectedTemplate.name : 'Select a template...'}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
              
              {showTemplates && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-auto">
                  <button
                    onClick={() => {
                      setSelectedTemplate(null);
                      setMessage('');
                      setShowTemplates(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-500 hover:bg-gray-50"
                  >
                    No template (custom message)
                  </button>
                  {templates.map((template) => (
                    <button
                      key={template._id}
                      onClick={() => handleTemplateSelect(template)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50"
                    >
                      <p className="text-sm font-medium text-gray-900">{template.name}</p>
                      <p className="text-xs text-gray-500 truncate">{template.body}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Message */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (selectedTemplate) setSelectedTemplate(null);
              }}
              placeholder="Type your message..."
              rows={4}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
            <div className="flex items-center justify-between mt-1">
              <p className="text-xs text-gray-500">
                Available: {'{{contact_name}}'}, {'{{company_name}}'}, {'{{deal.title}}'}
              </p>
              <p className="text-xs text-gray-500">
                {message.length} characters
              </p>
            </div>
          </div>

          {/* Preview */}
          {selectedTemplate && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs font-medium text-gray-500 mb-1">Preview:</p>
              <p className="text-sm text-gray-900 whitespace-pre-wrap">{message}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={!isConnected || !phone || (!message && !selectedTemplate) || sendMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sendMutation.isPending ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : sendMutation.isSuccess ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Sent!
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Send WhatsApp
              </>
            )}
          </button>
        </div>

        {/* Error */}
        {sendMutation.isError && (
          <div className="px-6 pb-4">
            <p className="text-sm text-red-600">
              {sendMutation.error?.response?.data?.message || 'Failed to send message'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
