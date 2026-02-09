import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { identitiesApi, skillsApi, subAgentsApi } from '../api/client';
import { PersonaCard } from '../components/PersonaCard';

export function PersonasPage() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: identities = [], isLoading } = useQuery({
    queryKey: ['identities'],
    queryFn: identitiesApi.getAll,
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  const { data: subAgents = [] } = useQuery({
    queryKey: ['subAgents'],
    queryFn: subAgentsApi.getAll,
  });

  const deleteMutation = useMutation({
    mutationFn: identitiesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['identities'] });
    },
  });

  const filteredIdentities = identities.filter(
    (identity) =>
      identity.name.toLowerCase().includes(search.toLowerCase()) ||
      identity.description.toLowerCase().includes(search.toLowerCase()),
  );

  const getSkillCount = (skillRefs: string[]) =>
    skillRefs.filter((id) => skills.some((s) => s.id === id)).length;

  const getSubAgentCount = (subAgentRefs: string[]) =>
    subAgentRefs.filter((id) => subAgents.some((s) => s.id === id)).length;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-surface-900 mb-2">Personas</h1>
          <p className="text-surface-500">
            Manage your AI agent identities and their unique personalities
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/personas/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New Persona
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
        <input
          type="text"
          placeholder="Search personas..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input pl-12"
        />
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 border-4 border-primary-200 border-t-primary-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-surface-500">Loading personas...</p>
        </div>
      ) : filteredIdentities.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-full bg-surface-100 mx-auto mb-4 flex items-center justify-center">
            <User className="w-10 h-10 text-surface-400" />
          </div>
          <h3 className="text-xl font-semibold text-surface-900 mb-2">
            {search ? 'No personas found' : 'No personas yet'}
          </h3>
          <p className="text-surface-500 mb-6">
            {search
              ? 'Try a different search term'
              : 'Create your first AI persona to get started'}
          </p>
          {!search && (
            <button
              type="button"
              onClick={() => navigate('/personas/new')}
              className="btn-primary"
            >
              Create Persona
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIdentities.map((identity) => (
            <PersonaCard
              key={identity.id}
              persona={identity}
              skillCount={getSkillCount(identity.skillRefs)}
              subAgentCount={getSubAgentCount(identity.subAgentRefs)}
              callbackCount={identity.defaultCallbacks?.length ?? 0}
              onView={() => navigate(`/personas/${identity.id}`)}
              onDelete={() => {
                if (
                  window.confirm(
                    `Are you sure you want to delete "${identity.name}"?`,
                  )
                ) {
                  deleteMutation.mutate(identity.id);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
