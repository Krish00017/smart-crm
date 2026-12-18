import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Target,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { dashboardApi } from '../services/api';
import { formatCurrency } from '../utils/format';

const COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444'];

function StatCard({ title, value, change, icon: Icon, trend, color = 'primary' }) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    green: 'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600'
  };

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
          {change !== undefined && (
            <div className="mt-1 flex items-center text-sm">
              {trend === 'up' ? (
                <TrendingUp className="text-green-500 mr-1" size={16} />
              ) : trend === 'down' ? (
                <TrendingDown className="text-red-500 mr-1" size={16} />
              ) : null}
              <span className={trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'}>
                {change > 0 ? '+' : ''}{change}% from last month
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.getData()
  });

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
        Failed to load dashboard data
      </div>
    );
  }

  const { kpis, charts, recentDeals } = data?.data || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <Link to="/pipeline" className="btn btn-primary">
          View Pipeline
          <ArrowRight className="ml-2" size={18} />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Pipeline Value"
          value={formatCurrency(kpis?.pipelineValue || 0)}
          icon={DollarSign}
          color="primary"
        />
        <StatCard
          title="Won This Month"
          value={formatCurrency(kpis?.wonThisMonth?.value || 0)}
          change={kpis?.momChange}
          trend={kpis?.momChange > 0 ? 'up' : kpis?.momChange < 0 ? 'down' : null}
          icon={Target}
          color="green"
        />
        <StatCard
          title="New Leads"
          value={kpis?.newLeads || 0}
          icon={Users}
          color="primary"
        />
        <StatCard
          title="Overdue Activities"
          value={kpis?.overdueActivities || 0}
          icon={AlertTriangle}
          color={kpis?.overdueActivities > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pipeline by Stage */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Pipeline by Stage</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts?.pipelineByStage || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value) => formatCurrency(value)}
                  labelStyle={{ color: '#374151' }}
                />
                <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Deals by Source */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Deals by Source</h3>
          <div className="h-80">
            {charts?.dealsBySource?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.dealsBySource}
                    dataKey="count"
                    nameKey="source"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {charts.dealsBySource.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Deals */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Recent Deals</h3>
          <Link to="/pipeline" className="text-sm text-primary-600 hover:text-primary-700">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Deal</th>
                <th>Contact</th>
                <th>Value</th>
                <th>Stage</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentDeals?.length > 0 ? (
                recentDeals.map((deal) => (
                  <tr key={deal._id}>
                    <td>
                      <Link
                        to={`/deal/${deal._id}`}
                        className="text-primary-600 hover:text-primary-700 font-medium"
                      >
                        {deal.title}
                      </Link>
                    </td>
                    <td>{deal.contactName || '-'}</td>
                    <td>{formatCurrency(deal.value)}</td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: deal.currentStage?.color + '20',
                          color: deal.currentStage?.color
                        }}
                      >
                        {deal.currentStage?.name}
                      </span>
                    </td>
                    <td>{deal.salespersonUserId?.name || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center text-gray-500 py-8">
                    No deals yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
