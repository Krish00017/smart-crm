import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Inbox,
  Check,
  X,
  RotateCcw,
  User,
  Phone,
  MessageSquare,
  Loader2
} from 'lucide-react';
import { leadInboxApi } from '../services/api';
import { formatRelativeDate } from '../utils/format';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const statusTabs = [
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'dismissed', label: 'Dismissed' }
];

export default function LeadInbox() {
  const [activeStatus, setActiveStatus] = useState('pending');
  const [acceptModal, setAcceptModal] = useState(null);
  const [acceptForm, setAcceptForm] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: '',
    note: ''
  });
  
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['leadInbox', activeStatus],
    queryFn: () => leadInboxApi.list({ status: activeStatus })
  });

  const acceptMutation = useMutation({
    mutationFn: ({ id, data }) => leadInboxApi.accept(id, data),
    onSuccess: () => {
      toast.success('Lead created');
      queryClient.invalidateQueries(['leadInbox']);
      queryClient.invalidateQueries(['leadInboxCount']);
      setAcceptModal(null);
    },
    onError: () => toast.error('Failed to accept lead')
  });

  const dismissMutation = useMutation({
    mutationFn: (id) => leadInboxApi.dismiss(id),
    onSuccess: () => {
      toast.success('Lead dismissed');
      queryClient.invalidateQueries(['leadInbox']);
      queryClient.invalidateQueries(['leadInboxCount']);
    },
    onError: () => toast.error('Failed to dismiss')
  });

  const restoreMutation = useMutation({
    mutationFn: (id) => leadInboxApi.restore(id),
    onSuccess: () => {
      toast.success('Restored to pending');
      queryClient.invalidateQueries(['leadInbox']);
      queryClient.invalidateQueries(['leadInboxCount']);
    },
    onError: () => toast.error('Failed to restore')
  });

  const openAcceptModal = (item) => {
    setAcceptForm({
      name: item.name || '',
      phone: item.phone || '',
      email: '',
      companyName: '',
      note: ''
    });
    setAcceptModal(item);
  };

  const handleAccept = () => {
    acceptMutation.mutate({
      id: acceptModal._id,
      data: acceptForm
    });
  };

  const items = data?.data?.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Lead Inbox</h1>
        <p className="text-gray-500">
          Review and accept suggested leads from WhatsApp
        </p>
      </div>

      {/* Status tabs */}
      <div className="flex border-b border-gray-200">
        {statusTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveStatus(tab.key)}
            className={clsx(
              'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors',
              activeStatus === tab.key
                ? 'border-primary-500 text-primary-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Items */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item._id} className="card p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    {item.channel === 'whatsapp_contact_card' ? (
                      <MessageSquare size={20} className="text-gray-600" />
                    ) : (
                      <Phone size={20} className="text-gray-600" />
                    )}
                  </div>
                  
                  <div>
                    <h3 className="font-medium text-gray-900">
                      {item.name || 'Unknown Contact'}
                    </h3>
                    <p className="text-sm text-gray-500">{item.phone || 'No phone'}</p>
                    
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <span>
                        {item.channel === 'whatsapp_contact_card' ? 'Contact card' : 'New number'}
                      </span>
                      {item.sharedByName && (
                        <span>Shared by {item.sharedByName}</span>
                      )}
                      <span>{formatRelativeDate(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.status === 'pending' && (
                    <>
                      <button
                        onClick={() => openAcceptModal(item)}
                        className="btn btn-sm btn-primary"
                      >
                        <Check size={16} className="mr-1" />
                        Accept
                      </button>
                      <button
                        onClick={() => dismissMutation.mutate(item._id)}
                        disabled={dismissMutation.isPending}
                        className="btn btn-sm btn-ghost text-red-600"
                      >
                        <X size={16} />
                      </button>
                    </>
                  )}
                  
                  {item.status === 'dismissed' && (
                    <button
                      onClick={() => restoreMutation.mutate(item._id)}
                      disabled={restoreMutation.isPending}
                      className="btn btn-sm btn-secondary"
                    >
                      <RotateCcw size={16} className="mr-1" />
                      Restore
                    </button>
                  )}
                  
                  {item.status === 'accepted' && item.dealId && (
                    <a
                      href={`/deal/${item.dealId._id || item.dealId}`}
                      className="btn btn-sm btn-secondary"
                    >
                      View Lead
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Inbox className="mx-auto text-gray-300" size={48} />
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            {activeStatus === 'pending' ? 'Inbox is empty' : `No ${activeStatus} items`}
          </h3>
          <p className="mt-2 text-gray-500">
            {activeStatus === 'pending'
              ? 'Suggested leads from WhatsApp will appear here'
              : `You have no ${activeStatus} leads`}
          </p>
        </div>
      )}

      {/* Accept Modal */}
      {acceptModal && (
        <div className="modal-backdrop" onClick={() => setAcceptModal(null)}>
          <div
            className="fixed inset-0 flex items-center justify-center p-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Accept Lead
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={acceptForm.name}
                    onChange={(e) => setAcceptForm({ ...acceptForm, name: e.target.value })}
                    className="input"
                    placeholder="Contact name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={acceptForm.phone}
                    onChange={(e) => setAcceptForm({ ...acceptForm, phone: e.target.value })}
                    className="input"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={acceptForm.email}
                    onChange={(e) => setAcceptForm({ ...acceptForm, email: e.target.value })}
                    className="input"
                    placeholder="email@example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    value={acceptForm.companyName}
                    onChange={(e) => setAcceptForm({ ...acceptForm, companyName: e.target.value })}
                    className="input"
                    placeholder="Company name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Note
                  </label>
                  <textarea
                    value={acceptForm.note}
                    onChange={(e) => setAcceptForm({ ...acceptForm, note: e.target.value })}
                    className="input"
                    rows={2}
                    placeholder="Add a note..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setAcceptModal(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAccept}
                  disabled={!acceptForm.name || acceptMutation.isPending}
                  className="btn btn-primary"
                >
                  {acceptMutation.isPending && (
                    <Loader2 size={16} className="mr-2 animate-spin" />
                  )}
                  Create Lead
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
