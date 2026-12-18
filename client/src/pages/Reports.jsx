import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
  Cell,
  FunnelChart,
  Funnel,
  LabelList
} from 'recharts';
import { reportsApi } from '../services/api';
import { formatCurrency, formatNumber } from '../utils/format';

const COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444'];

const periods = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'this_year', label: 'This Year' },
  { value: 'last_12_months', label: 'Last 12 Months' }
];

function HeadlineCard({ title, value, subtitle }) {
  return (
    <div className="card p-4 text-center">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
      {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
  );
}

export default function Reports() {
  const [period, setPeriod] = useState('this_month');

  const { data, isLoading } = useQuery({
    queryKey: ['reports', period],
    queryFn: () => reportsApi.getData(period)
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const { headline, funnel, lostReasons, leaderboard, sources } = data?.data || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Reports</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="border-gray-300 rounded-lg"
        >
          {periods.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <HeadlineCard title="Total Deals" value={headline?.totalDeals || 0} />
        <HeadlineCard title="Won" value={headline?.wonDeals || 0} />
        <HeadlineCard title="Lost" value={headline?.lostDeals || 0} />
        <HeadlineCard title="Open" value={headline?.openDeals || 0} />
        <HeadlineCard 
          title="Win Rate" 
          value={`${headline?.winRate || 0}%`}
        />
        <HeadlineCard 
          title="Total Value" 
          value={formatCurrency(headline?.totalValue || 0)}
        />
        <HeadlineCard 
          title="Won Value" 
          value={formatCurrency(headline?.wonValue || 0)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funnel */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Pipeline Funnel</h3>
          <div className="h-80">
            {funnel?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value) => formatNumber(value)} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {funnel.map((entry, index) => (
                      <Cell key={index} fill={entry.color || COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Why We Lose */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Why We Lose</h3>
          <div className="h-80">
            {lostReasons?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={lostReasons}
                    dataKey="count"
                    nameKey="reason"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {lostReasons.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                No lost deals in this period
              </div>
            )}
          </div>
        </div>

        {/* Leaderboard */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Leaderboard</h3>
          {leaderboard?.length > 0 ? (
            <div className="space-y-3">
              {leaderboard.map((person, index) => (
                <div
                  key={person.userId}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium ${
                      index === 0 ? 'bg-yellow-100 text-yellow-700' :
                      index === 1 ? 'bg-gray-200 text-gray-700' :
                      index === 2 ? 'bg-orange-100 text-orange-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {person.rank}
                    </span>
                    <span className="font-medium text-gray-900">{person.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(person.wonValue)}</p>
                    <p className="text-xs text-gray-500">{person.wonCount} deals</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-500">
              No wins in this period
            </div>
          )}
        </div>

        {/* Sources */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Deal Sources</h3>
          {sources?.length > 0 ? (
            <div className="space-y-3">
              {sources.map((source, index) => (
                <div
                  key={source.source}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="font-medium text-gray-900">{source.source}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{source.count} deals</p>
                    <p className="text-xs text-green-600">
                      {source.conversionRate}% conversion
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-500">
              No source data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
