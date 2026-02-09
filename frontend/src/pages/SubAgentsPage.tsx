import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bot, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { subAgentsApi } from '../api/client';
import { SubAgentCard } from '../components/SubAgentCard';

export function SubAgentsPage() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: subAgents = [], isLoading } = useQuery({
    queryKey: ['subAgents'],
    queryFn: subAgentsApi.getAll,
  });

  const deleteMutation = useMutation({
    mutationFn: subAgentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subAgents'] });
    },
  });

  const filteredSubAgents = subAgents.filter(
    (subAgent) =>
      subAgent.name.toLowerCase().includes(search.toLowerCase()) ||
      subAgent.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-surface-900 mb-2">
            SubAgents
          </h1>
          <p className="text-surface-500">
            Configure specialized agent instances with custom permissions
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/subagents/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New SubAgent
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
        <input
          type="text"
          placeholder="Search subagents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-12"
        />
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-surface-500">Loading subagents...</p>
        </div>
      ) : filteredSubAgents.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-full bg-surface-100 mx-auto mb-4 flex items-center justify-center">
            <Bot className="w-10 h-10 text-surface-400" />
          </div>
          <h3 className="text-xl font-semibold text-surface-900 mb-2">
            {search ? 'No subagents found' : 'No subagents yet'}
          </h3>
          <p className="text-surface-500 mb-6">
            {search
              ? 'Try a different search term'
              : 'Create your first subagent to extend capabilities'}
          </p>
          {!search && (
            <button
              type="button"
              onClick={() => navigate('/subagents/new')}
              className="btn-primary"
            >
              Create SubAgent
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSubAgents.map((subAgent) => (
            <SubAgentCard
              key={subAgent.id}
              subAgent={subAgent}
              onView={() => navigate(`/subagents/${subAgent.id}`)}
              onDelete={() => {
                if (
                  window.confirm(
                    `Are you sure you want to delete "${subAgent.name}"?`,
                  )
                ) {
                  deleteMutation.mutate(subAgent.id);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
