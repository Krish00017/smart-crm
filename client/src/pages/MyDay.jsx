import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Trophy,
  DollarSign,
  Briefcase,
  AlertTriangle,
  Phone,
  Mail,
  Calendar,
  CheckSquare,
  MessageSquare,
  Check,
  Clock,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { myDayApi, activitiesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { formatCurrency, formatActivityDate } from '../utils/format';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const activityIcons = {
  call: Phone,
  email: Mail,
  meeting: Calendar,
  task: CheckSquare,
  follow_up: MessageSquare
};

function KPICard({ title, value, icon: Icon, color }) {
  const colorClasses = {
    green: 'bg-green-50 text-green-600',
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    red: 'bg-red-50 text-red-600'
  };

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <div className={clsx('p-2 rounded-lg', colorClasses[color])}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-2xl font-semibold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{title}</p>
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ activity, onComplete, onSnooze, isLoading }) {
  const Icon = activityIcons[activity.type] || CheckSquare;
  const isLate = activity.isOverdue;

  return (
    <div className={clsx(
      'flex items-start gap-3 p-3 bg-white rounded-lg border',
      isLate && 'border-l-4 border-l-red-500'
    )}>
      <div className={clsx(
        'p-1.5 rounded',
        isLate ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'
      )}>
        <Icon size={16} />
      </div>
      
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 text-sm">{activity.title}</p>
        {activity.dealId && (
          <Link
            to={`/deal/${activity.dealId._id}`}
            className="text-xs text-primary-600 hover:text-primary-700"
          >
            {activity.dealId.title}
          </Link>
        )}
        
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={() => onComplete(activity)}
            disabled={isLoading}
            className="btn btn-xs btn-primary"
          >
            <Check size={12} className="mr-1" />
            Done
          </button>
          <button
            onClick={() => onSnooze(activity)}
            className="btn btn-xs btn-ghost"
          >
            <Clock size={12} className="mr-1" />
            Tomorrow
          </button>
        </div>
      </div>
      
      {activity.dueTime && (
        <span className="text-xs text-gray-500">{activity.dueTime}</span>
      )}
    </div>
  );
}

function NeedsAttentionCard({ title, items, emptyText }) {
  return (
    <div className="card p-4">
      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
        <AlertCircle size={16} className="text-yellow-500" />
        {title}
      </h4>
      {items?.length > 0 ? (
        <div className="space-y-2">
          {items.map((item) => (
            <Link
              key={item._id}
              to={`/deal/${item._id}`}
              className="block p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
            >
              <p className="text-sm font-medium text-gray-900">{item.title}</p>
              <p className="text-xs text-gray-500">
                {item.contactName} • {formatCurrency(item.value || 0)}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500">{emptyText}</p>
      )}
    </div>
  );
}

export default function MyDay() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['myDay'],
    queryFn: () => myDayApi.getData()
  });

  const completeMutation = useMutation({
    mutationFn: ({ id }) => activitiesApi.complete(id, {}),
    onSuccess: () => {
      toast.success('Activity completed');
      queryClient.invalidateQueries(['myDay']);
    },
    onError: () => toast.error('Failed to complete activity')
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id }) => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return activitiesApi.reschedule(id, { dueDate: tomorrow.toISOString() });
    },
    onSuccess: () => {
      toast.success('Activity rescheduled');
      queryClient.invalidateQueries(['myDay']);
    },
    onError: () => toast.error('Failed to reschedule')
  });

  const handleComplete = (activity) => {
    completeMutation.mutate({ id: activity._id });
  };

  const handleSnooze = (activity) => {
    rescheduleMutation.mutate({ id: activity._id });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg">
        Failed to load My Day data
      </div>
    );
  }

  const { greeting, kpis, activities, needsAttention } = data?.data || {};

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          {greeting}, {user?.name?.split(' ')[0]}!
        </h1>
        <p className="text-gray-500">Here's your day at a glance</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard
          title="Deals Won"
          value={kpis?.dealsWon || 0}
          icon={Trophy}
          color="green"
        />
        <KPICard
          title="Value Won"
          value={formatCurrency(kpis?.valueWon || 0)}
          icon={DollarSign}
          color="blue"
        />
        <KPICard
          title="Open Deals"
          value={kpis?.openDeals || 0}
          icon={Briefcase}
          color="purple"
        />
        <KPICard
          title="Overdue"
          value={kpis?.overdueActivities || 0}
          icon={AlertTriangle}
          color={kpis?.overdueActivities > 0 ? 'red' : 'green'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activities */}
        <div className="lg:col-span-2 space-y-4">
          {/* Late */}
          {activities?.late?.length > 0 && (
            <div>
              <h3 className="font-medium text-red-600 mb-3 flex items-center gap-2">
                <AlertTriangle size={16} />
                Late ({activities.late.length})
              </h3>
              <div className="space-y-2">
                {activities.late.map((activity) => (
                  <ActivityItem
                    key={activity._id}
                    activity={activity}
                    onComplete={handleComplete}
                    onSnooze={handleSnooze}
                    isLoading={completeMutation.isPending || rescheduleMutation.isPending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Today */}
          <div>
            <h3 className="font-medium text-gray-900 mb-3">
              Today ({activities?.today?.length || 0})
            </h3>
            {activities?.today?.length > 0 ? (
              <div className="space-y-2">
                {activities.today.map((activity) => (
                  <ActivityItem
                    key={activity._id}
                    activity={activity}
                    onComplete={handleComplete}
                    onSnooze={handleSnooze}
                    isLoading={completeMutation.isPending || rescheduleMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="p-4 bg-green-50 rounded-lg text-green-700 text-sm">
                No activities scheduled for today. Great job staying on top of things!
              </div>
            )}
          </div>

          {/* Upcoming */}
          {activities?.upcoming?.length > 0 && (
            <div>
              <h3 className="font-medium text-gray-900 mb-3">
                Next 7 Days ({activities.upcoming.length})
              </h3>
              <div className="space-y-2">
                {activities.upcoming.map((activity) => (
                  <div
                    key={activity._id}
                    className="flex items-center gap-3 p-3 bg-white rounded-lg border"
                  >
                    <div className="p-1.5 rounded bg-gray-100 text-gray-600">
                      {(() => {
                        const Icon = activityIcons[activity.type] || CheckSquare;
                        return <Icon size={16} />;
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{activity.title}</p>
                      {activity.dealId && (
                        <p className="text-xs text-gray-500">{activity.dealId.title}</p>
                      )}
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatActivityDate(activity.dueDate)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Needs Attention */}
        <div className="space-y-4">
          <NeedsAttentionCard
            title="No Next Step"
            items={needsAttention?.noNextStep}
            emptyText="All deals have activities planned"
          />
          <NeedsAttentionCard
            title="Close Date Passed"
            items={needsAttention?.closeDatePassed}
            emptyText="No overdue close dates"
          />
          <NeedsAttentionCard
            title="Quiet for 14+ Days"
            items={needsAttention?.quietDeals}
            emptyText="All deals have recent activity"
          />
        </div>
      </div>
    </div>
  );
}
