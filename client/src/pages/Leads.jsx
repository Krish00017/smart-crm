import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, User, Phone, Mail, ArrowRight } from 'lucide-react';
import { dealsApi } from '../services/api';
import { useUIStore } from '../stores/uiStore';
import { formatCurrency, formatDate, formatRelativeDate } from '../utils/format';
import clsx from 'clsx';

export default function Leads() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { openCreateDeal } = useUIStore();

  const { data, isLoading } = useQuery({
    queryKey: ['leads', search, page],
    queryFn: () => dealsApi.list({
      type: 'lead',
      search: search || undefined,
      page,
      limit: 20
    })
  });

  const leads = data?.data?.deals || [];
  const pagination = data?.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Leads</h1>
          <p className="text-gray-500">{pagination?.total || 0} total leads</p>
        </div>
        <button
          onClick={() => openCreateDeal({ type: 'lead' })}
          className="btn btn-primary"
        >
          <Plus size={18} className="mr-1" />
          New Lead
        </button>
      </div>

      {/* Search and filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Leads list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : leads.length > 0 ? (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Lead</th>
                <th>Contact</th>
                <th>Source</th>
                <th>Stage</th>
                <th>Score</th>
                <th>Created</th>
                <th>Owner</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {leads.map((lead) => (
                <tr key={lead._id}>
                  <td>
                    <Link
                      to={`/deal/${lead._id}`}
                      className="font-medium text-primary-600 hover:text-primary-700"
                    >
                      {lead.title}
                    </Link>
                    {lead.companyName && (
                      <p className="text-xs text-gray-500">{lead.companyName}</p>
                    )}
                  </td>
                  <td>
                    <div className="text-sm">
                      <p>{lead.contactName || '-'}</p>
                      {lead.email && (
                        <a
                          href={`mailto:${lead.email}`}
                          className="text-xs text-gray-500 flex items-center gap-1 hover:text-primary-600"
                        >
                          <Mail size={12} />
                          {lead.email}
                        </a>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="text-sm text-gray-600">{lead.source || '-'}</span>
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        backgroundColor: lead.currentStage?.color + '20',
                        color: lead.currentStage?.color
                      }}
                    >
                      {lead.currentStage?.name}
                    </span>
                  </td>
                  <td>
                    <span className={clsx(
                      'px-2 py-0.5 rounded text-xs font-medium',
                      lead.score >= 70 ? 'bg-green-100 text-green-700' :
                      lead.score >= 40 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    )}>
                      {lead.score || 0}
                    </span>
                  </td>
                  <td>
                    <span className="text-sm text-gray-500">
                      {formatRelativeDate(lead.createdAt)}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <User size={14} />
                      {lead.salespersonUserId?.name || '-'}
                    </div>
                  </td>
                  <td>
                    <Link
                      to={`/deal/${lead._id}`}
                      className="btn btn-ghost btn-sm"
                    >
                      <ArrowRight size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-gray-200">
              <span className="text-sm text-gray-500">
                Page {pagination.page} of {pagination.pages}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn btn-sm btn-secondary"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                  disabled={page === pagination.pages}
                  className="btn btn-sm btn-secondary"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <User className="mx-auto text-gray-300" size={48} />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No leads</h3>
          <p className="mt-2 text-gray-500">
            Get started by creating your first lead
          </p>
          <button
            onClick={() => openCreateDeal({ type: 'lead' })}
            className="btn btn-primary mt-4"
          >
            <Plus size={18} className="mr-1" />
            New Lead
          </button>
        </div>
      )}
    </div>
  );
}
