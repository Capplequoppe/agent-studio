import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bot,
  ChevronRight,
  ListTodo,
  Play,
  Save,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  identitiesApi,
  sessionsApi,
  skillsApi,
  subAgentsApi,
  tasksApi,
} from '../api/client';
import { CallbackFormSection } from '../components/CallbackFormSection';
import { TaskStatusBadge } from '../components/TaskStatusBadge';
import type { CreateCallbackRequest, CreateIdentityRequest } from '../types';

export function PersonaFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<CreateIdentityRequest>({
    name: '',
    description: '',
    content: '',
    skillRefs: [],
    subAgentRefs: [],
    defaultCallbacks: [],
  });

  const { data: existingPersona } = useQuery({
    queryKey: ['identity', id],
    queryFn: () => {
      if (!id) throw new Error('ID is required');
      return identitiesApi.getById(id);
    },
    enabled: isEditing && !!id,
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  const { data: subAgents = [] } = useQuery({
    queryKey: ['subAgents'],
    queryFn: subAgentsApi.getAll,
  });

  // Fetch all identities for report_to callback target selection
  const { data: allIdentities = [] } = useQuery({
    queryKey: ['identities'],
    queryFn: identitiesApi.getAll,
  });

  // Fetch tasks for this identity
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', { identityId: id }],
    queryFn: () => {
      if (!id) throw new Error('ID is required');
      return tasksApi.getAll({ identityId: id });
    },
    enabled: isEditing && !!id,
  });

  // Fetch sessions for this identity
  const { data: sessions = [] } = useQuery({
    queryKey: ['sessions', { identityId: id }],
    queryFn: () => {
      if (!id) throw new Error('ID is required');
      return sessionsApi.getAll(id);
    },
    enabled: isEditing && !!id,
  });

  const startTaskMutation = useMutation({
    mutationFn: tasksApi.start,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  useEffect(() => {
    if (existingPersona) {
      setFormData({
        name: existingPersona.name,
        description: existingPersona.description,
        content: existingPersona.content,
        skillRefs: existingPersona.skillRefs,
        subAgentRefs: existingPersona.subAgentRefs,
        defaultCallbacks: existingPersona.defaultCallbacks.map((cb) => {
          const callback: CreateCallbackRequest = {
            type: cb.type,
            triggerOnSuccess: cb.triggerOnSuccess,
            triggerOnFailure: cb.triggerOnFailure,
          };
          if (cb.type === 'webhook' && cb.webhookConfig) {
            callback.webhookConfig = cb.webhookConfig;
          }
          if (cb.type === 'report_to' && cb.reportToConfig) {
            callback.reportToConfig = cb.reportToConfig;
          }
          return callback;
        }),
      });
    }
  }, [existingPersona]);

  const createMutation = useMutation({
    mutationFn: identitiesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['identities'] });
      navigate('/personas');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: CreateIdentityRequest) => {
      if (!id) throw new Error('ID is required');
      return identitiesApi.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['identities'] });
      queryClient.invalidateQueries({ queryKey: ['identity', id] });
      navigate('/personas');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const toggleSkillRef = (skillId: string) => {
    setFormData((prev) => {
      const currentRefs = prev.skillRefs ?? [];
      const isIncluded = currentRefs.includes(skillId);
      const newSkillRefs = isIncluded
        ? currentRefs.filter((id) => id !== skillId)
        : [...currentRefs, skillId];
      return {
        ...prev,
        skillRefs: newSkillRefs,
      };
    });
  };

  const toggleSubAgentRef = (subAgentId: string) => {
    setFormData((prev) => {
      const currentRefs = prev.subAgentRefs ?? [];
      const isIncluded = currentRefs.includes(subAgentId);
      const newSubAgentRefs = isIncluded
        ? currentRefs.filter((id) => id !== subAgentId)
        : [...currentRefs, subAgentId];
      return {
        ...prev,
        subAgentRefs: newSubAgentRefs,
      };
    });
  };

  const handleCallbacksChange = (callbacks: CreateCallbackRequest[]) => {
    setFormData((prev) => ({
      ...prev,
      defaultCallbacks: callbacks,
    }));
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto">
      <button
        type="button"
        onClick={() => navigate('/personas')}
        className="flex items-center gap-2 text-surface-600 hover:text-surface-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Personas
      </button>

      <div className="card p-8">
        <h1 className="text-2xl font-bold text-surface-900 mb-6">
          {isEditing ? 'Edit Persona' : 'Create New Persona'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="persona-name"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Name
            </label>
            <input
              id="persona-name"
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g., Alex the Architect"
              className="input"
              required
            />
          </div>

          <div>
            <label
              htmlFor="persona-description"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Description
            </label>
            <input
              id="persona-description"
              type="text"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="A brief description of who this persona is"
              className="input"
              required
            />
          </div>

          <div>
            <label
              htmlFor="persona-content"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Persona Definition
            </label>
            <textarea
              id="persona-content"
              value={formData.content}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="Define the persona's personality, expertise, communication style, and background..."
              className="input min-h-[200px] resize-y"
              required
            />
            <p className="text-sm text-surface-500 mt-2">
              This is the system prompt that defines how the AI will behave as
              this persona.
            </p>
          </div>

          {/* Skills Selection */}
          {skills.length > 0 && (
            <div>
              <div className="block text-sm font-medium text-surface-700 mb-3">
                <Sparkles className="w-4 h-4 inline mr-2 text-amber-500" />
                Skills
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {skills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkillRef(skill.id)}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      (formData.skillRefs ?? []).includes(skill.id)
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-surface-200 hover:border-surface-300'
                    }`}
                  >
                    <p className="font-medium text-surface-900 truncate">
                      {skill.name}
                    </p>
                    <p className="text-sm text-surface-500 truncate">
                      {skill.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SubAgents Selection */}
          {subAgents.length > 0 && (
            <div>
              <div className="block text-sm font-medium text-surface-700 mb-3">
                <Bot className="w-4 h-4 inline mr-2 text-cyan-500" />
                SubAgents
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {subAgents.map((subAgent) => (
                  <button
                    key={subAgent.id}
                    type="button"
                    onClick={() => toggleSubAgentRef(subAgent.id)}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      (formData.subAgentRefs ?? []).includes(subAgent.id)
                        ? 'border-cyan-400 bg-cyan-50'
                        : 'border-surface-200 hover:border-surface-300'
                    }`}
                  >
                    <p className="font-medium text-surface-900 truncate">
                      {subAgent.name}
                    </p>
                    <p className="text-sm text-surface-500 truncate">
                      {subAgent.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Default Callbacks */}
          <CallbackFormSection
            callbacks={formData.defaultCallbacks || []}
            onChange={handleCallbacksChange}
            identities={allIdentities}
            title="Default Callbacks"
            description="These callbacks will apply to all tasks created for this persona"
          />

          <div className="flex items-center gap-4 pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary flex items-center gap-2"
            >
              <Save className="w-5 h-5" />
              {isLoading
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Persona'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/personas')}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Tasks Section */}
      {isEditing && (
        <div className="card p-6 mt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-primary-500" />
              <h2 className="text-lg font-semibold text-surface-900">Tasks</h2>
              <span className="text-sm text-surface-500">({tasks.length})</span>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/tasks/new?identityId=${id}`)}
              className="btn-primary text-sm py-1.5"
            >
              New Task
            </button>
          </div>

          {tasks.length === 0 ? (
            <p className="text-surface-500 text-sm">
              No tasks for this persona yet.
            </p>
          ) : (
            <div className="space-y-3">
              {tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between p-3 bg-surface-50 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <TaskStatusBadge status={task.status} />
                    <div className="min-w-0">
                      <p className="font-medium text-surface-900 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-surface-500 truncate">
                        {task.prompt.slice(0, 60)}
                        {task.prompt.length > 60 ? '...' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    {task.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => startTaskMutation.mutate(task.id)}
                        disabled={startTaskMutation.isPending}
                        className="p-1.5 rounded text-green-600 hover:bg-green-50"
                        title="Start task"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="p-1.5 rounded text-surface-500 hover:bg-surface-100"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {tasks.length > 5 && (
                <button
                  type="button"
                  onClick={() => navigate(`/tasks?identityId=${id}`)}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  View all {tasks.length} tasks →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sessions Section */}
      {isEditing && (
        <div className="card p-6 mt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-cyan-500" />
              <h2 className="text-lg font-semibold text-surface-900">
                Sessions
              </h2>
              <span className="text-sm text-surface-500">
                ({sessions.length})
              </span>
            </div>
          </div>

          {sessions.length === 0 ? (
            <p className="text-surface-500 text-sm">
              No sessions for this persona yet. Start a task to create a
              session.
            </p>
          ) : (
            <div className="space-y-3">
              {sessions.slice(0, 5).map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between p-3 bg-surface-50 rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        session.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-surface-200 text-surface-600'
                      }`}
                    >
                      {session.status}
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-surface-900 truncate">
                        {session.id.slice(0, 16)}...
                      </p>
                      <p className="text-xs text-surface-500">
                        {session.messageCount} messages • {session.model}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/sessions/${session.id}`)}
                    className="p-1.5 rounded text-surface-500 hover:bg-surface-100 ml-3"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {sessions.length > 5 && (
                <button
                  type="button"
                  onClick={() => navigate(`/sessions?identityId=${id}`)}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  View all {sessions.length} sessions →
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
