import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Edit,
  Star,
  Phone,
  Mail,
  Globe,
  MapPin,
  Calendar,
  DollarSign,
  User,
  Tag,
  Clock,
  MessageSquare,
  CheckSquare,
  FileText,
  Plus,
  Trophy,
  XCircle,
  RefreshCw,
  ArrowRight,
  MessageCircle
} from 'lucide-react';
import { dealsApi, stagesApi } from '../services/api';
import { formatCurrency, formatDate, formatRelativeDate, formatPhone } from '../utils/format';
import WhatsAppComposer from '../components/WhatsAppComposer';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function DealView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showWhatsAppComposer, setShowWhatsAppComposer] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['deal', id],
    queryFn: () => dealsApi.getById(id)
  });

  const { data: stagesData } = useQuery({
    queryKey: ['stages'],
    queryFn: () => stagesApi.list({ activeOnly: true })
  });

  const followMutation = useMutation({
    mutationFn: () => dealsApi.follow(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['deal', id]);
      toast.success('Follow status updated');
    }
  });

  const convertMutation = useMutation({
    mutationFn: () => dealsApi.convert(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['deal', id]);
      toast.success('Lead converted to opportunity');
    },
    onError: () => toast.error('Failed to convert lead')
  });

  const transitionMutation = useMutation({
    mutationFn: (stageId) => dealsApi.transition(id, { stageId }),
    onSuccess: () => {
      queryClient.invalidateQueries(['deal', id]);
      toast.success('Stage updated');
    },
    onError: () => toast.error('Failed to update stage')
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !data?.data?.deal) {
    return (
      <div className="card p-12 text-center">
        <h3 className="text-lg font-medium text-gray-900">Deal not found</h3>
        <Link to="/pipeline" className="btn btn-primary mt-4">
          Back to Pipeline
        </Link>
      </div>
    );
  }

  const deal = data.data.deal;
  const stages = stagesData?.data?.stages || [];
  const activeStages = stages.filter(s => s.type === 'active');
  const wonStage = stages.find(s => s.type === 'won');
  const lostStage = stages.find(s => s.type === 'lost');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold text-gray-900">{deal.title}</h1>
              <span className={clsx(
                'badge',
                deal.type === 'lead' ? 'badge-blue' : 'badge-purple'
              )}>
                {deal.type}
              </span>
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
              {deal.companyName && <span>{deal.companyName}</span>}
              <span>Created {formatRelativeDate(deal.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => followMutation.mutate()}
            className={clsx(
              'btn btn-ghost',
              deal.followers?.includes(deal.salespersonUserId?._id) && 'text-yellow-500'
            )}
          >
            <Star size={18} />
          </button>
          <button className="btn btn-secondary">
            <Edit size={18} className="mr-1" />
            Edit
          </button>
        </div>
      </div>

      {/* Stage bar */}
      <div className="card p-4">
        <div className="flex items-center gap-2">
          {activeStages.map((stage, index) => {
            const isCurrent = deal.currentStage?._id === stage._id;
            const isPast = activeStages.findIndex(s => s._id === deal.currentStage?._id) > index;
            
            return (
              <button
                key={stage._id}
                onClick={() => !deal.wonAt && !deal.lostAt && transitionMutation.mutate(stage._id)}
                disabled={deal.wonAt || deal.lostAt || transitionMutation.isPending}
                className={clsx(
                  'flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors',
                  isCurrent
                    ? 'text-white'
                    : isPast
                    ? 'bg-gray-200 text-gray-700'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                )}
                style={isCurrent ? { backgroundColor: stage.color } : {}}
              >
                {stage.name}
              </button>
            );
          })}
          
          {/* Won/Lost buttons */}
          <button
            onClick={() => !deal.wonAt && !deal.lostAt && transitionMutation.mutate(wonStage?._id)}
            disabled={deal.wonAt || transitionMutation.isPending}
            className={clsx(
              'py-2 px-3 rounded-lg text-sm font-medium transition-colors',
              deal.wonAt
                ? 'bg-green-500 text-white'
                : 'bg-green-100 text-green-700 hover:bg-green-200'
            )}
          >
            <Trophy size={16} className="inline mr-1" />
            Won
          </button>
          <button
            onClick={() => !deal.wonAt && !deal.lostAt && transitionMutation.mutate(lostStage?._id)}
            disabled={deal.lostAt || transitionMutation.isPending}
            className={clsx(
              'py-2 px-3 rounded-lg text-sm font-medium transition-colors',
              deal.lostAt
                ? 'bg-red-500 text-white'
                : 'bg-red-100 text-red-700 hover:bg-red-200'
            )}
          >
            <XCircle size={16} className="inline mr-1" />
            Lost
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Convert lead button */}
          {deal.type === 'lead' && !deal.wonAt && !deal.lostAt && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
              <div>
                <h3 className="font-medium text-blue-900">Ready to convert?</h3>
                <p className="text-sm text-blue-700">Convert this lead to an opportunity to move it through your sales pipeline.</p>
              </div>
              <button
                onClick={() => convertMutation.mutate()}
                disabled={convertMutation.isPending}
                className="btn btn-primary"
              >
                <ArrowRight size={18} className="mr-1" />
                Convert to Opportunity
              </button>
            </div>
          )}

          {/* Quick actions */}
          <div className="card p-4">
            <h3 className="font-medium text-gray-900 mb-3">Quick Actions</h3>
            <div className="flex flex-wrap gap-2">
              {deal.phone && (
                <a
                  href={`tel:${deal.phone}`}
                  className="btn btn-secondary btn-sm"
                >
                  <Phone size={16} className="mr-1" />
                  Call
                </a>
              )}
              {deal.email && (
                <a
                  href={`mailto:${deal.email}`}
                  className="btn btn-secondary btn-sm"
                >
                  <Mail size={16} className="mr-1" />
                  Email
                </a>
              )}
              {deal.phone && (
                <button
                  onClick={() => setShowWhatsAppComposer(true)}
                  className="btn btn-secondary btn-sm bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                >
                  <MessageCircle size={16} className="mr-1" />
                  WhatsApp
                </button>
              )}
              <button className="btn btn-secondary btn-sm">
                <Plus size={16} className="mr-1" />
                Add Activity
              </button>
              <button className="btn btn-secondary btn-sm">
                <FileText size={16} className="mr-1" />
                Add Note
              </button>
            </div>
          </div>

          {/* Timeline placeholder */}
          <div className="card p-4">
            <h3 className="font-medium text-gray-900 mb-4">Activity Timeline</h3>
            <div className="text-center py-8 text-gray-500">
              Timeline events will appear here
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Deal info */}
          <div className="card p-4">
            <h3 className="font-medium text-gray-900 mb-4">Deal Information</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <DollarSign size={18} className="text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Value</p>
                  <p className="font-medium">{formatCurrency(deal.value)}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Calendar size={18} className="text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Expected Close</p>
                  <p className="font-medium">
                    {deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '-'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <User size={18} className="text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Owner</p>
                  <p className="font-medium">
                    {deal.salespersonUserId?.name || deal.salesperson || '-'}
                  </p>
                </div>
              </div>
              
              {deal.source && (
                <div className="flex items-center gap-3">
                  <Globe size={18} className="text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Source</p>
                    <p className="font-medium">{deal.source}</p>
                  </div>
                </div>
              )}

              {deal.score > 0 && (
                <div className="flex items-center gap-3">
                  <Star size={18} className="text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Score</p>
                    <p className={clsx(
                      'font-medium',
                      deal.score >= 70 ? 'text-green-600' :
                      deal.score >= 40 ? 'text-yellow-600' :
                      'text-gray-600'
                    )}>
                      {deal.score}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {deal.tags?.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-500 mb-2">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {deal.tags.map((tag) => (
                    <span
                      key={tag._id}
                      className="px-2 py-1 rounded text-xs"
                      style={{
                        backgroundColor: tag.color + '20',
                        color: tag.color
                      }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Contact info */}
          <div className="card p-4">
            <h3 className="font-medium text-gray-900 mb-4">Contact</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <User size={18} className="text-gray-400" />
                <span>{deal.contactName || '-'}</span>
              </div>
              
              {deal.email && (
                <div className="flex items-center gap-3">
                  <Mail size={18} className="text-gray-400" />
                  <a href={`mailto:${deal.email}`} className="text-primary-600 hover:underline">
                    {deal.email}
                  </a>
                </div>
              )}
              
              {deal.phone && (
                <div className="flex items-center gap-3">
                  <Phone size={18} className="text-gray-400" />
                  <a href={`tel:${deal.phone}`} className="text-primary-600 hover:underline">
                    {formatPhone(deal.phone)}
                  </a>
                </div>
              )}
              
              {deal.companyName && (
                <div className="flex items-center gap-3">
                  <Globe size={18} className="text-gray-400" />
                  <span>{deal.companyName}</span>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {deal.notes && (
            <div className="card p-4">
              <h3 className="font-medium text-gray-900 mb-2">Notes</h3>
              <p className="text-sm text-gray-600">{deal.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* WhatsApp Composer Modal */}
      <WhatsAppComposer
        isOpen={showWhatsAppComposer}
        onClose={() => setShowWhatsAppComposer(false)}
        deal={deal}
        initialPhone={deal.phone || deal.mobile}
      />
    </div>
  );
}
