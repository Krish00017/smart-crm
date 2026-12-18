import { useQuery } from '@tanstack/react-query';
import { Zap } from 'lucide-react';
import { automationApi } from '../../services/api';

export default function AutomationSettings() {
  const { data, isLoading } = useQuery({
    queryKey: ['automationRules'],
    queryFn: () => automationApi.listRules()
  });

  const rules = data?.data?.rules || [];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Automation Rules</h2>
        <p className="text-gray-500">Automate actions based on deal events</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : rules.length > 0 ? (
        <div className="card divide-y divide-gray-200">
          {rules.map((rule) => (
            <div key={rule._id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Zap size={18} className="text-yellow-500" />
                  <span className="font-medium text-gray-900">{rule.name}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded ${
                  rule.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {rule.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Trigger: {rule.trigger.replace('_', ' ')}
                {rule.actions?.length > 0 && ` → ${rule.actions.length} action(s)`}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-8 text-center">
          <Zap className="mx-auto text-gray-300" size={48} />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No automation rules</h3>
          <p className="mt-2 text-gray-500">
            Automation rules can be created via the API
          </p>
        </div>
      )}
    </div>
  );
}
