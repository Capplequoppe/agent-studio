import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Search, Terminal } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsApi } from '../api/client';
import { SessionCard } from '../components/SessionCard';
import type { SessionStatus } from '../types';

const statusFilters: Array<{ value: SessionStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Sessions' },
  { value: 'pending', label: 'Pending' },
  { value: 'running', label: 'Running' },
  { value: 'stopped', label: 'Stopped' },
  { value: 'error', label: 'Error' },
];

export function SessionsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SessionStatus | 'all'>(
    'all',
  );
  const [showActiveOnly, setShowActiveOnly] = useState(false);

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ['sessions', showActiveOnly ? 'active' : 'all'],
    queryFn: () =>
      showActiveOnly ? sessionsApi.getActive() : sessionsApi.getAll(),
  });

  const stopMutation = useMutation({
    mutationFn: sessionsApi.stop,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });

  const filteredSessions = sessions.filter((session) => {
    const matchesSearch =
      session.id.toLowerCase().includes(search.toLowerCase()) ||
      session.workingDirectory.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' || session.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeSessions = sessions.filter((s) => s.isActive);

  if (sessionsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-surface-900">Sessions</h1>
          <p className="text-surface-500 mt-1">
            Monitor and manage active sessions
          </p>
        </div>
        {activeSessions.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg">
            <Activity className="w-5 h-5" />
            <span className="font-medium">
              {activeSessions.length} active session
              {activeSessions.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
          <input
            type="text"
            placeholder="Search sessions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as SessionStatus | 'all')
          }
          className="input min-w-[150px]"
        >
          {statusFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 px-4 py-2 bg-surface-50 rounded-lg cursor-pointer">
          <input
            type="checkbox"
            checked={showActiveOnly}
            onChange={(e) => setShowActiveOnly(e.target.checked)}
            className="rounded border-surface-300"
          />
          <span className="text-sm text-surface-700">Active only</span>
        </label>
      </div>

      {/* Session List */}
      {filteredSessions.length === 0 ? (
        <div className="text-center py-16">
          <Terminal className="w-16 h-16 text-surface-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-surface-700 mb-2">
            No sessions found
          </h3>
          <p className="text-surface-500 mb-6">
            {search || statusFilter !== 'all' || showActiveOnly
              ? 'Try adjusting your filters'
              : 'Sessions are created when tasks are started'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onView={() => navigate(`/sessions/${session.id}`)}
              onStop={() => stopMutation.mutate(session.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
