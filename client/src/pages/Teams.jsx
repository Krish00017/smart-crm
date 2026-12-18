import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Users, Trophy, Briefcase, ArrowRight } from 'lucide-react';
import { teamsApi } from '../services/api';
import { formatCurrency } from '../utils/format';

export default function Teams() {
  const { data, isLoading } = useQuery({
    queryKey: ['teams'],
    queryFn: () => teamsApi.list()
  });

  const teams = data?.data?.teams || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Teams</h1>
        <p className="text-gray-500">Sales team performance overview</p>
      </div>

      {teams.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team) => (
            <div key={team._id} className="card">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary-50 rounded-lg">
                      <Users size={24} className="text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{team.name}</h3>
                      <p className="text-sm text-gray-500">
                        {team.leaderId?.name || 'No leader'} • {team.members?.length || 0} members
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 text-gray-500 mb-1">
                      <Briefcase size={14} />
                      <span className="text-xs">Open</span>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">
                      {team.stats?.openDeals || 0}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatCurrency(team.stats?.openValue || 0)}
                    </p>
                  </div>

                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 text-green-600 mb-1">
                      <Trophy size={14} />
                      <span className="text-xs">Won</span>
                    </div>
                    <p className="text-lg font-semibold text-green-700">
                      {team.stats?.wonDeals || 0}
                    </p>
                    <p className="text-xs text-green-600">
                      {formatCurrency(team.stats?.wonValue || 0)}
                    </p>
                  </div>
                </div>

                {/* Members preview */}
                <div className="mt-4">
                  <p className="text-xs font-medium text-gray-500 mb-2">Team Members</p>
                  <div className="flex -space-x-2">
                    {team.members?.slice(0, 5).map((member, i) => (
                      <div
                        key={member._id}
                        className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-medium border-2 border-white"
                        title={member.name}
                      >
                        {member.name?.charAt(0)}
                      </div>
                    ))}
                    {team.members?.length > 5 && (
                      <div className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-medium border-2 border-white">
                        +{team.members.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
                <Link
                  to={`/pipeline?teamId=${team._id}`}
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
                >
                  View Pipeline
                  <ArrowRight size={14} className="ml-1" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Users className="mx-auto text-gray-300" size={48} />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No teams</h3>
          <p className="mt-2 text-gray-500">
            Teams can be created in Settings
          </p>
        </div>
      )}
    </div>
  );
}
