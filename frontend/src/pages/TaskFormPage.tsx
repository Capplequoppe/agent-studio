import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  GitMerge,
  Link2,
  Play,
  Save,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { identitiesApi, tasksApi } from '../api/client';
import { CallbackFormSection } from '../components/CallbackFormSection';
import { TaskStatusBadge } from '../components/TaskStatusBadge';
import type {
  CallbackMergeStrategy,
  CreateCallbackRequest,
  TaskResultFormat,
} from '../types';

export function TaskFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = id === 'new';

  // Get preselected identity from query param
  const preselectedIdentityId = searchParams.get('identityId') ?? '';

  const [formData, setFormData] = useState<{
    title: string;
    prompt: string;
    priority: number;
    resultFormat: TaskResultFormat;
    identityRef: string;
    callbacks: CreateCallbackRequest[];
    callbackMergeStrategy: CallbackMergeStrategy;
  }>({
    title: '',
    prompt: '',
    priority: 5,
    resultFormat: 'text',
    identityRef: preselectedIdentityId,
    callbacks: [],
    callbackMergeStrategy: 'append',
  });

  const { data: task, isLoading: taskLoading } = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => {
      if (!id) throw new Error('Task ID is required');
      return tasksApi.getById(id);
    },
    enabled: !isNew && !!id,
  });

  const { data: identities = [] } = useQuery({
    queryKey: ['identities'],
    queryFn: identitiesApi.getAll,
  });

  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title,
        prompt: task.prompt,
        priority: task.priority,
        resultFormat: task.resultFormat,
        identityRef: task.identityRef,
        callbacks: task.callbacks.map((cb) => {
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
        callbackMergeStrategy: task.callbackMergeStrategy ?? 'append',
      });
    }
  }, [task]);

  const createMutation = useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      navigate('/tasks');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: {
      title?: string;
      prompt?: string;
      priority?: number;
      resultFormat?: TaskResultFormat;
      callbacks?: CreateCallbackRequest[];
      callbackMergeStrategy?: CallbackMergeStrategy;
    }) => {
      if (!id) throw new Error('Task ID is required');
      return tasksApi.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
    },
  });

  const startMutation = useMutation({
    mutationFn: () => {
      if (!id) throw new Error('Task ID is required');
      return tasksApi.start(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => {
      if (!id) throw new Error('Task ID is required');
      return tasksApi.cancel(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['tasks', id] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isNew) {
      createMutation.mutate({
        title: formData.title,
        prompt: formData.prompt,
        priority: formData.priority,
        resultFormat: formData.resultFormat,
        identityRef: formData.identityRef,
        ...(formData.callbacks.length > 0 && { callbacks: formData.callbacks }),
        ...(formData.callbacks.length > 0 && {
          callbackMergeStrategy: formData.callbackMergeStrategy,
        }),
      });
    } else {
      updateMutation.mutate({
        title: formData.title,
        prompt: formData.prompt,
        priority: formData.priority,
        resultFormat: formData.resultFormat,
        ...(formData.callbacks.length > 0 && { callbacks: formData.callbacks }),
        ...(formData.callbacks.length > 0 && {
          callbackMergeStrategy: formData.callbackMergeStrategy,
        }),
      });
    }
  };

  const handleCallbacksChange = (callbacks: CreateCallbackRequest[]) => {
    setFormData((prev) => ({ ...prev, callbacks }));
  };

  if (taskLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  const isPending = task?.status === 'pending';
  const canEdit = isNew || isPending;
  const canStart = !isNew && isPending;
  const canCancel =
    !isNew && (task?.status === 'pending' || task?.status === 'in_progress');

  const identity = identities.find((i) => i.id === formData.identityRef);
  const identityCallbackCount = identity?.defaultCallbacks?.length ?? 0;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          type="button"
          onClick={() => navigate('/tasks')}
          className="p-2 rounded-lg hover:bg-surface-100 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-surface-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-surface-900">
              {isNew ? 'Create Task' : task?.title || 'Task Details'}
            </h1>
            {task && <TaskStatusBadge status={task.status} />}
          </div>
          {identity && !isNew && (
            <p className="text-surface-500 mt-1">
              Assigned to <span className="font-medium">{identity.name}</span>
            </p>
          )}
        </div>
        {!isNew && (
          <div className="flex gap-2">
            {canStart && (
              <button
                type="button"
                onClick={() => startMutation.mutate()}
                disabled={startMutation.isPending}
                className="btn-primary flex items-center gap-2"
              >
                <Play className="w-4 h-4" />
                Start
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
                className="px-4 py-2 rounded-lg border border-amber-200 text-amber-600 hover:bg-amber-50 flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Cancel
              </button>
            )}
          </div>
        )}
      </div>

      {/* Chain Info (for callback-created tasks) */}
      {task?.sourceTaskId && (
        <div className="card p-4 mb-6 bg-purple-50 border-purple-200">
          <div className="flex items-center gap-3">
            <Link2 className="w-5 h-5 text-purple-500" />
            <div>
              <p className="text-sm font-medium text-purple-900">
                Created by Callback Chain
              </p>
              <p className="text-xs text-purple-600">
                Source Task: {task.sourceTaskId} • Chain Depth:{' '}
                {task.chainDepth}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6 space-y-6">
          {/* Title */}
          <div>
            <label
              htmlFor="task-title"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Title *
            </label>
            <input
              id="task-title"
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="input w-full"
              placeholder="e.g., refactorAuth"
              required
              disabled={!canEdit}
            />
            <p className="text-xs text-surface-500 mt-1">
              A short identifier for the task (alphanumeric, underscore, hyphen)
            </p>
          </div>

          {/* Identity */}
          <div>
            <label
              htmlFor="task-identity"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Identity (Persona) *
            </label>
            <select
              id="task-identity"
              value={formData.identityRef}
              onChange={(e) =>
                setFormData({ ...formData, identityRef: e.target.value })
              }
              className="input w-full"
              required
              disabled={!isNew}
            >
              <option value="">Select an identity...</option>
              {identities.map((identity) => (
                <option key={identity.id} value={identity.id}>
                  {identity.name}
                  {identity.defaultCallbacks?.length > 0
                    ? ` (${identity.defaultCallbacks.length} default callbacks)`
                    : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-surface-500 mt-1">
              The AI persona that will execute this task
            </p>
          </div>

          {/* Priority */}
          <div>
            <label
              htmlFor="task-priority"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Priority: {formData.priority}
            </label>
            <input
              id="task-priority"
              type="range"
              min="1"
              max="10"
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: Number(e.target.value) })
              }
              className="w-full"
              disabled={!canEdit}
            />
            <div className="flex justify-between text-xs text-surface-500 mt-1">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>

          {/* Result Format */}
          <div>
            <div className="block text-sm font-medium text-surface-700 mb-2">
              Result Format
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="resultFormat"
                  value="text"
                  checked={formData.resultFormat === 'text'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resultFormat: e.target.value as TaskResultFormat,
                    })
                  }
                  disabled={!canEdit}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-surface-700">Plain Text</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="resultFormat"
                  value="json"
                  checked={formData.resultFormat === 'json'}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      resultFormat: e.target.value as TaskResultFormat,
                    })
                  }
                  disabled={!canEdit}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-surface-700">JSON</span>
              </label>
            </div>
            <p className="text-xs text-surface-500 mt-1">
              Format for the task result output
            </p>
          </div>

          {/* Prompt */}
          <div>
            <label
              htmlFor="task-prompt"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Prompt / Instructions *
            </label>
            <textarea
              id="task-prompt"
              value={formData.prompt}
              onChange={(e) =>
                setFormData({ ...formData, prompt: e.target.value })
              }
              className="input w-full font-mono text-sm"
              rows={8}
              placeholder="Describe what the task should accomplish..."
              required
              disabled={!canEdit}
            />
            <p className="text-xs text-surface-500 mt-1">
              Detailed instructions for the AI to execute
            </p>
          </div>
        </div>

        {/* Callbacks Section */}
        <div className="card p-6 space-y-6">
          {/* Merge Strategy (only show if identity has default callbacks) */}
          {identityCallbackCount > 0 && (
            <div>
              <div className="block text-sm font-medium text-surface-700 mb-2">
                <GitMerge className="w-4 h-4 inline mr-2 text-purple-500" />
                Callback Merge Strategy
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mergeStrategy"
                    value="append"
                    checked={formData.callbackMergeStrategy === 'append'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        callbackMergeStrategy: e.target
                          .value as CallbackMergeStrategy,
                      })
                    }
                    disabled={!canEdit}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-surface-700">Append</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="mergeStrategy"
                    value="replace"
                    checked={formData.callbackMergeStrategy === 'replace'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        callbackMergeStrategy: e.target
                          .value as CallbackMergeStrategy,
                      })
                    }
                    disabled={!canEdit}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-surface-700">Replace</span>
                </label>
              </div>
              <p className="text-xs text-surface-500 mt-1">
                {formData.callbackMergeStrategy === 'append' ? (
                  <>
                    Task callbacks will be added after the{' '}
                    <span className="font-medium">
                      {identityCallbackCount} identity default
                      {identityCallbackCount === 1 ? '' : 's'}
                    </span>
                  </>
                ) : (
                  <>
                    Task callbacks will{' '}
                    <span className="font-medium">replace</span> the{' '}
                    {identityCallbackCount} identity default
                    {identityCallbackCount === 1 ? '' : 's'}
                  </>
                )}
              </p>
            </div>
          )}

          {/* Identity Default Callbacks Preview */}
          {identityCallbackCount > 0 &&
            formData.callbackMergeStrategy === 'append' && (
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200">
                <div className="flex items-center gap-2 mb-2">
                  <Bell className="w-4 h-4 text-surface-500" />
                  <span className="text-sm font-medium text-surface-700">
                    Identity Default Callbacks
                  </span>
                </div>
                <div className="space-y-2">
                  {identity?.defaultCallbacks?.map((cb, index) => (
                    <div
                      key={`${cb.type}-${index}-${cb.type === 'webhook' ? cb.webhookConfig?.url : cb.reportToConfig?.targetIdentityId}`}
                      className="flex items-center gap-2 text-sm text-surface-600"
                    >
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          cb.type === 'webhook'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        {cb.type === 'webhook' ? 'Webhook' : 'Report To'}
                      </span>
                      <span className="truncate">
                        {cb.type === 'webhook'
                          ? cb.webhookConfig?.url
                          : identities.find(
                              (i) =>
                                i.id === cb.reportToConfig?.targetIdentityId,
                            )?.name || 'Unknown'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* Task-specific Callbacks */}
          <CallbackFormSection
            callbacks={formData.callbacks}
            onChange={handleCallbacksChange}
            identities={identities}
            title="Task-Specific Callbacks"
            description={
              identityCallbackCount > 0
                ? formData.callbackMergeStrategy === 'append'
                  ? 'These callbacks will run after identity defaults'
                  : 'These callbacks will replace identity defaults'
                : 'Configure callbacks for this specific task'
            }
            disabled={!canEdit}
          />
        </div>

        {/* Result/Error display for completed tasks */}
        {task?.result && (
          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-surface-900">Result</h3>
              <span className="text-xs text-surface-500 bg-surface-100 px-2 py-1 rounded">
                {task.resultFormat.toUpperCase()}
              </span>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-lg p-4">
              <pre className="text-green-700 text-sm whitespace-pre-wrap overflow-x-auto">
                {task.resultFormat === 'json'
                  ? (() => {
                      try {
                        return JSON.stringify(JSON.parse(task.result), null, 2);
                      } catch {
                        return task.result;
                      }
                    })()
                  : task.result}
              </pre>
            </div>
          </div>
        )}

        {task?.error && (
          <div className="card p-6">
            <h3 className="font-semibold text-surface-900 mb-3">Error</h3>
            <div className="bg-red-50 border border-red-100 rounded-lg p-4">
              <pre className="text-red-700 text-sm whitespace-pre-wrap">
                {task.error}
              </pre>
            </div>
          </div>
        )}

        {/* Session info */}
        {task?.sessionRef && (
          <div className="card p-6">
            <h3 className="font-semibold text-surface-900 mb-3">
              Session Information
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-surface-500">Session ID:</span>
                <span className="font-mono text-surface-700">
                  {task.sessionRef}
                </span>
              </div>
              {task.startedAt && (
                <div className="flex justify-between">
                  <span className="text-surface-500">Started:</span>
                  <span className="text-surface-700">
                    {new Date(task.startedAt).toLocaleString()}
                  </span>
                </div>
              )}
              {task.completedAt && (
                <div className="flex justify-between">
                  <span className="text-surface-500">Completed:</span>
                  <span className="text-surface-700">
                    {new Date(task.completedAt).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/sessions/${task.sessionRef}`)}
                  className="text-primary-600 hover:text-primary-700 font-medium"
                >
                  View Session Details →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        {canEdit && (
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="px-6 py-2.5 rounded-xl border border-surface-200 text-surface-700 hover:bg-surface-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="btn-primary flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {isNew ? 'Create Task' : 'Save Changes'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
