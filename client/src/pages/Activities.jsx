import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  Calendar,
  CheckSquare,
  MessageSquare,
  FileText,
  Check,
  Clock,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { activitiesApi } from '../services/api';
import { formatActivityDate, formatDate } from '../utils/format';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const activityIcons = {
  call: Phone,
  email: Mail,
  meeting: Calendar,
  task: CheckSquare,
  follow_up: MessageSquare,
  note: FileText
};

const statusFilters = [
  { key: 'late', label: 'Late', color: 'red' },
  { key: 'today', label: 'Today', color: 'yellow' },
  { key: 'upcoming', label: 'Upcoming', color: 'blue' },
  { key: 'done', label: 'Done', color: 'green' }
];

export default function Activities() {
  const [activeFilter, setActiveFilter] = useState('today');
  const [selectedType, setSelectedType] = useState('');
  const queryClient = useQueryClient();

  // Get counts
  const { data: counts } = useQuery({
    queryKey: ['activityCounts'],
    queryFn: () => activitiesApi.getCounts()
  });

  // Get activities
  const { data: activitiesData, isLoading } = useQuery({
    queryKey: ['activities', activeFilter, selectedType],
    queryFn: () => activitiesApi.list({
      overdue: activeFilter === 'late',
      today: activeFilter === 'today',
      upcoming: activeFilter === 'upcoming',
      status: activeFilter === 'done' ? 'completed' : 'pending',
      type: selectedType || undefined
    })
  });

  // Complete activity
  const completeMutation = useMutation({
    mutationFn: ({ id, outcomeNote }) => activitiesApi.complete(id, { outcomeNote }),
    onSuccess: () => {
      toast.success('Activity completed');
      queryClient.invalidateQueries(['activities']);
      queryClient.invalidateQueries(['activityCounts']);
    },
    onError: () => toast.error('Failed to complete activity')
  });

  // Reschedule activity
  const rescheduleMutation = useMutation({
    mutationFn: ({ id, dueDate }) => activitiesApi.reschedule(id, { dueDate }),
    onSuccess: () => {
      toast.success('Activity rescheduled');
      queryClient.invalidateQueries(['activities']);
      queryClient.invalidateQueries(['activityCounts']);
    },
    onError: () => toast.error('Failed to reschedule activity')
  });

  const handleQuickComplete = (activity) => {
    completeMutation.mutate({ id: activity._id });
  };

  const handleSnooze = (activity, days) => {
    const newDate = new Date();
    newDate.setDate(newDate.getDate() + days);
    rescheduleMutation.mutate({ id: activity._id, dueDate: newDate.toISOString() });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Activities</h1>
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-3">
        {statusFilters.map((filter) => (
          <button
            key={filter.key}
            onClick={() => setActiveFilter(filter.key)}
            className={clsx(
              'chip',
              activeFilter === filter.key ? 'chip-active' : 'chip-inactive'
            )}
          >
            {filter.label}
            <span className={clsx(
              'ml-2 px-1.5 py-0.5 rounded-full text-xs',
              activeFilter === filter.key ? 'bg-primary-200' : 'bg-gray-200'
            )}>
              {counts?.data?.[filter.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Type filter */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Type:</span>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="text-sm border-gray-300 rounded-lg"
        >
          <option value="">All types</option>
          <option value="call">Calls</option>
          <option value="email">Emails</option>
          <option value="meeting">Meetings</option>
          <option value="task">Tasks</option>
          <option value="follow_up">Follow-ups</option>
        </select>
      </div>

      {/* Activities list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <div className="space-y-3">
          {activitiesData?.data?.activities?.length > 0 ? (
            activitiesData.data.activities.map((activity) => {
              const Icon = activityIcons[activity.type] || CheckSquare;
              const isLate = activity.isOverdue;
              
              return (
                <div
                  key={activity._id}
                  className={clsx(
                    'card p-4 hover:shadow-md transition-shadow',
                    isLate && 'border-l-4 border-l-red-500'
                  )}
                >
                  <div className="flex items-start gap-4">
                    <div className={clsx(
                      'p-2 rounded-lg',
                      isLate ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'
                    )}>
                      <Icon size={20} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-medium text-gray-900">{activity.title}</h3>
                          {activity.dealId && (
                            <Link
                              to={`/deal/${activity.dealId._id}`}
                              className="text-sm text-primary-600 hover:text-primary-700 flex items-center mt-0.5"
                            >
                              {activity.dealId.title}
                              <ChevronRight size={14} />
                            </Link>
                          )}
                          {activity.dealId?.contactName && (
                            <p className="text-sm text-gray-500 mt-0.5">
                              {activity.dealId.contactName}
                              {activity.dealId.companyName && ` • ${activity.dealId.companyName}`}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={clsx(
                            'text-sm flex items-center gap-1',
                            isLate ? 'text-red-600' : 'text-gray-500'
                          )}>
                            {isLate && <AlertCircle size={14} />}
                            {formatActivityDate(activity.dueDate)}
                            {activity.dueTime && ` at ${activity.dueTime}`}
                          </span>
                        </div>
                      </div>

                      {activity.description && (
                        <p className="text-sm text-gray-600 mt-2">{activity.description}</p>
                      )}

                      {/* Actions */}
                      {activity.status === 'pending' && (
                        <div className="flex items-center gap-2 mt-3">
                          <button
                            onClick={() => handleQuickComplete(activity)}
                            disabled={completeMutation.isPending}
                            className="btn btn-sm btn-primary"
                          >
                            <Check size={16} className="mr-1" />
                            Done
                          </button>
                          <button
                            onClick={() => handleSnooze(activity, 1)}
                            className="btn btn-sm btn-secondary"
                          >
                            <Clock size={16} className="mr-1" />
                            Tomorrow
                          </button>
                          <button
                            onClick={() => handleSnooze(activity, 3)}
                            className="btn btn-sm btn-ghost"
                          >
                            +3 days
                          </button>
                        </div>
                      )}

                      {activity.status === 'completed' && activity.outcomeNote && (
                        <div className="mt-2 p-2 bg-green-50 rounded text-sm text-green-700">
                          <span className="font-medium">Note:</span> {activity.outcomeNote}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="card p-12 text-center">
              <CheckSquare className="mx-auto text-gray-300" size={48} />
              <h3 className="mt-4 text-lg font-medium text-gray-900">No activities</h3>
              <p className="mt-2 text-gray-500">
                {activeFilter === 'done' 
                  ? 'No completed activities yet'
                  : 'All caught up! No pending activities.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
