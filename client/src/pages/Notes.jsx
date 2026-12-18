import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileText, Search, Calendar, User } from 'lucide-react';
import { formatDate, formatRelativeDate } from '../utils/format';

// Using a mock for now - would need a notes endpoint
export default function Notes() {
  const [search, setSearch] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Notes</h1>
        <p className="text-gray-500">All notes from your deals</p>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Notes list - placeholder */}
      <div className="card p-12 text-center">
        <FileText className="mx-auto text-gray-300" size={48} />
        <h3 className="mt-4 text-lg font-medium text-gray-900">Notes from deals</h3>
        <p className="mt-2 text-gray-500">
          Notes logged on deals will appear here, grouped by day
        </p>
      </div>
    </div>
  );
}
