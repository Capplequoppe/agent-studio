import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ListTodo, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { identitiesApi, tasksApi } from '../api/client';
import { TaskCard } from '../components/TaskCard';
import type { TaskStatus } from '../types';

const statusFilters: Array<{ value: TaskStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Tasks' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'Running' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function TasksPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [identityFilter, setIdentityFilter] = useState<string>('');

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: [
      'tasks',
      statusFilter !== 'all' ? statusFilter : undefined,
      identityFilter || undefined,
    ],
    queryFn: () =>
      tasksApi.getAll({
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(identityFilter && { identityId: identityFilter }),
      }),
  });

  const { data: identities = [] } = useQuery({
    queryKey: ['identities'],
    queryFn: identitiesApi.getAll,
  });

  const startMutation = useMutation({
    mutationFn: tasksApi.start,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: tasksApi.cancel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: tasksApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const filteredTasks = tasks.filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase()),
  );

  const getIdentity = (identityId: string) =>
    identities.find((i) => i.id === identityId);

  if (tasksLoading) {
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
          <h1 className="text-3xl font-bold text-surface-900">Task Queue</h1>
          <p className="text-surface-500 mt-1">
            Manage and monitor task execution
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/tasks/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as TaskStatus | 'all')
          }
          className="input min-w-[150px]"
        >
          {statusFilters.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>

        <select
          value={identityFilter}
          onChange={(e) => setIdentityFilter(e.target.value)}
          className="input min-w-[150px]"
        >
          <option value="">All Identities</option>
          {identities.map((identity) => (
            <option key={identity.id} value={identity.id}>
              {identity.name}
            </option>
          ))}
        </select>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-16">
          <ListTodo className="w-16 h-16 text-surface-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-surface-700 mb-2">
            No tasks found
          </h3>
          <p className="text-surface-500 mb-6">
            {search || statusFilter !== 'all' || identityFilter
              ? 'Try adjusting your filters'
              : 'Create your first task to get started'}
          </p>
          {!search && statusFilter === 'all' && !identityFilter && (
            <button
              type="button"
              onClick={() => navigate('/tasks/new')}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create Task
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              identity={getIdentity(task.identityRef)}
              onView={() => navigate(`/tasks/${task.id}`)}
              onStart={() => startMutation.mutate(task.id)}
              onCancel={() => cancelMutation.mutate(task.id)}
              onDelete={() => {
                if (confirm('Are you sure you want to delete this task?')) {
                  deleteMutation.mutate(task.id);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
