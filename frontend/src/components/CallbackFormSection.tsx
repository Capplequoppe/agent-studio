import {
  Bell,
  ChevronDown,
  ChevronUp,
  Globe,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type {
  CallbackType,
  CreateCallbackRequest,
  IdentityDto,
} from '../types';

interface CallbackFormSectionProps {
  callbacks: CreateCallbackRequest[];
  onChange: (callbacks: CreateCallbackRequest[]) => void;
  identities: IdentityDto[];
  title?: string;
  description?: string;
  disabled?: boolean;
}

interface CallbackItemProps {
  callback: CreateCallbackRequest;
  index: number;
  onUpdate: (index: number, callback: CreateCallbackRequest) => void;
  onRemove: (index: number) => void;
  identities: IdentityDto[];
  disabled?: boolean;
}

function CallbackItem({
  callback,
  index,
  onUpdate,
  onRemove,
  identities,
  disabled,
}: CallbackItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const updateField = <K extends keyof CreateCallbackRequest>(
    field: K,
    value: CreateCallbackRequest[K],
  ) => {
    onUpdate(index, { ...callback, [field]: value });
  };

  const updateWebhookField = (
    field: keyof NonNullable<CreateCallbackRequest['webhookConfig']>,
    value: string | number | boolean | Record<string, string>,
  ) => {
    onUpdate(index, {
      ...callback,
      webhookConfig: {
        url: callback.webhookConfig?.url ?? '',
        ...callback.webhookConfig,
        [field]: value,
      },
    });
  };

  const updateReportToField = (
    field: keyof NonNullable<CreateCallbackRequest['reportToConfig']>,
    value: string | number,
  ) => {
    onUpdate(index, {
      ...callback,
      reportToConfig: {
        targetIdentityId: callback.reportToConfig?.targetIdentityId ?? '',
        taskTitle: callback.reportToConfig?.taskTitle ?? '',
        taskPromptTemplate: callback.reportToConfig?.taskPromptTemplate ?? '',
        ...callback.reportToConfig,
        [field]: value,
      },
    });
  };

  const handleTypeChange = (newType: CallbackType) => {
    if (newType === 'webhook') {
      const updated: CreateCallbackRequest = {
        ...callback,
        type: newType,
        webhookConfig: { url: '' },
      };
      onUpdate(index, updated);
    } else {
      const updated: CreateCallbackRequest = {
        ...callback,
        type: newType,
        reportToConfig: {
          targetIdentityId: '',
          taskTitle: '',
          taskPromptTemplate: '',
        },
      };
      onUpdate(index, updated);
    }
  };

  const targetIdentity = identities.find(
    (i) => i.id === callback.reportToConfig?.targetIdentityId,
  );

  return (
    <div className="border border-surface-200 rounded-xl bg-white overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center gap-3 p-4 bg-surface-50 cursor-pointer hover:bg-surface-100 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
        onKeyDown={(e) => e.key === 'Enter' && setIsExpanded(!isExpanded)}
      >
        <div
          className={`p-2 rounded-lg ${
            callback.type === 'webhook'
              ? 'bg-blue-100 text-blue-600'
              : 'bg-purple-100 text-purple-600'
          }`}
        >
          {callback.type === 'webhook' ? (
            <Globe className="w-4 h-4" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-surface-900">
            {callback.type === 'webhook' ? 'Webhook' : 'Report To'}
          </p>
          <p className="text-sm text-surface-500 truncate">
            {callback.type === 'webhook'
              ? callback.webhookConfig?.url || 'No URL configured'
              : targetIdentity?.name || 'No target configured'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {callback.triggerOnSuccess && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
              Success
            </span>
          )}
          {callback.triggerOnFailure && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
              Failure
            </span>
          )}
          {!disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(index);
              }}
              className="p-1.5 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-surface-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-surface-400" />
          )}
        </div>
      </div>

      {/* Body */}
      {isExpanded && (
        <div className="p-4 space-y-4 border-t border-surface-200">
          {/* Callback Type */}
          <div>
            <div className="block text-sm font-medium text-surface-700 mb-2">
              Callback Type
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange('webhook')}
                disabled={disabled}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all ${
                  callback.type === 'webhook'
                    ? 'border-blue-400 bg-blue-50 text-blue-700'
                    : 'border-surface-200 text-surface-600 hover:border-surface-300'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Globe className="w-4 h-4" />
                Webhook
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('report_to')}
                disabled={disabled}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all ${
                  callback.type === 'report_to'
                    ? 'border-purple-400 bg-purple-50 text-purple-700'
                    : 'border-surface-200 text-surface-600 hover:border-surface-300'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Send className="w-4 h-4" />
                Report To
              </button>
            </div>
          </div>

          {/* Trigger Conditions */}
          <div>
            <div className="block text-sm font-medium text-surface-700 mb-2">
              Trigger When
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={callback.triggerOnSuccess ?? true}
                  onChange={(e) =>
                    updateField('triggerOnSuccess', e.target.checked)
                  }
                  disabled={disabled}
                  className="w-4 h-4 rounded border-surface-300 text-green-600 focus:ring-green-500"
                />
                <span className="text-surface-700">Task Succeeds</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={callback.triggerOnFailure ?? true}
                  onChange={(e) =>
                    updateField('triggerOnFailure', e.target.checked)
                  }
                  disabled={disabled}
                  className="w-4 h-4 rounded border-surface-300 text-red-600 focus:ring-red-500"
                />
                <span className="text-surface-700">Task Fails</span>
              </label>
            </div>
          </div>

          {/* Webhook Configuration */}
          {callback.type === 'webhook' && (
            <div className="space-y-4 pt-2">
              <div>
                <label
                  htmlFor={`callback-${index}-url`}
                  className="block text-sm font-medium text-surface-700 mb-2"
                >
                  Webhook URL *
                </label>
                <input
                  id={`callback-${index}-url`}
                  type="url"
                  value={callback.webhookConfig?.url ?? ''}
                  onChange={(e) => updateWebhookField('url', e.target.value)}
                  placeholder="https://api.example.com/webhook"
                  className="input w-full"
                  disabled={disabled}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor={`callback-${index}-method`}
                    className="block text-sm font-medium text-surface-700 mb-2"
                  >
                    HTTP Method
                  </label>
                  <select
                    id={`callback-${index}-method`}
                    value={callback.webhookConfig?.method ?? 'POST'}
                    onChange={(e) =>
                      updateWebhookField('method', e.target.value)
                    }
                    className="input w-full"
                    disabled={disabled}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="PATCH">PATCH</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`callback-${index}-timeout`}
                    className="block text-sm font-medium text-surface-700 mb-2"
                  >
                    Timeout (ms)
                  </label>
                  <input
                    id={`callback-${index}-timeout`}
                    type="number"
                    value={callback.webhookConfig?.timeoutMs ?? 30000}
                    onChange={(e) =>
                      updateWebhookField('timeoutMs', Number(e.target.value))
                    }
                    min={1000}
                    max={300000}
                    className="input w-full"
                    disabled={disabled}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor={`callback-${index}-retry`}
                    className="block text-sm font-medium text-surface-700 mb-2"
                  >
                    Retry Count
                  </label>
                  <input
                    id={`callback-${index}-retry`}
                    type="number"
                    value={callback.webhookConfig?.retryCount ?? 3}
                    onChange={(e) =>
                      updateWebhookField('retryCount', Number(e.target.value))
                    }
                    min={0}
                    max={10}
                    className="input w-full"
                    disabled={disabled}
                  />
                </div>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2">
                    <input
                      type="checkbox"
                      checked={callback.webhookConfig?.includeResult ?? true}
                      onChange={(e) =>
                        updateWebhookField('includeResult', e.target.checked)
                      }
                      disabled={disabled}
                      className="w-4 h-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-surface-700">Include Result</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Report To Configuration */}
          {callback.type === 'report_to' && (
            <div className="space-y-4 pt-2">
              <div>
                <label
                  htmlFor={`callback-${index}-target`}
                  className="block text-sm font-medium text-surface-700 mb-2"
                >
                  <Users className="w-4 h-4 inline mr-1" />
                  Target Identity *
                </label>
                <select
                  id={`callback-${index}-target`}
                  value={callback.reportToConfig?.targetIdentityId ?? ''}
                  onChange={(e) =>
                    updateReportToField('targetIdentityId', e.target.value)
                  }
                  className="input w-full"
                  disabled={disabled}
                  required
                >
                  <option value="">Select an identity...</option>
                  {identities.map((identity) => (
                    <option key={identity.id} value={identity.id}>
                      {identity.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-surface-500 mt-1">
                  The identity that will receive a task when callback triggers
                </p>
              </div>

              <div>
                <label
                  htmlFor={`callback-${index}-title`}
                  className="block text-sm font-medium text-surface-700 mb-2"
                >
                  Task Title *
                </label>
                <input
                  id={`callback-${index}-title`}
                  type="text"
                  value={callback.reportToConfig?.taskTitle ?? ''}
                  onChange={(e) =>
                    updateReportToField('taskTitle', e.target.value)
                  }
                  placeholder="e.g., Review completed task"
                  className="input w-full"
                  disabled={disabled}
                  required
                />
              </div>

              <div>
                <label
                  htmlFor={`callback-${index}-priority`}
                  className="block text-sm font-medium text-surface-700 mb-2"
                >
                  Priority
                </label>
                <input
                  id={`callback-${index}-priority`}
                  type="range"
                  min="1"
                  max="10"
                  value={callback.reportToConfig?.priority ?? 5}
                  onChange={(e) =>
                    updateReportToField('priority', Number(e.target.value))
                  }
                  className="w-full"
                  disabled={disabled}
                />
                <div className="flex justify-between text-xs text-surface-500 mt-1">
                  <span>Low (1)</span>
                  <span>{callback.reportToConfig?.priority ?? 5}</span>
                  <span>High (10)</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`callback-${index}-prompt`}
                  className="block text-sm font-medium text-surface-700 mb-2"
                >
                  Task Prompt Template *
                </label>
                <textarea
                  id={`callback-${index}-prompt`}
                  value={callback.reportToConfig?.taskPromptTemplate ?? ''}
                  onChange={(e) =>
                    updateReportToField('taskPromptTemplate', e.target.value)
                  }
                  placeholder={`An employee task has {{status}}.

Task: {{sourceTaskTitle}}
Result: {{result}}

Please review and take any necessary follow-up actions.`}
                  className="input w-full font-mono text-sm"
                  rows={6}
                  disabled={disabled}
                  required
                />
                <div className="mt-2 text-xs text-surface-500">
                  <p className="font-medium mb-1">Available variables:</p>
                  <div className="flex flex-wrap gap-2">
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{result}}'}
                    </code>
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{error}}'}
                    </code>
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{status}}'}
                    </code>
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{sourceTaskId}}'}
                    </code>
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{sourceTaskTitle}}'}
                    </code>
                    <code className="px-1.5 py-0.5 bg-surface-100 rounded">
                      {'{{sourceIdentityName}}'}
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CallbackFormSection({
  callbacks,
  onChange,
  identities,
  title = 'Completion Callbacks',
  description = 'Configure actions to trigger when tasks complete or fail',
  disabled = false,
}: CallbackFormSectionProps) {
  const addCallback = (type: CallbackType) => {
    const newCallback: CreateCallbackRequest = {
      type,
      triggerOnSuccess: true,
      triggerOnFailure: true,
      ...(type === 'webhook' && { webhookConfig: { url: '' } }),
      ...(type === 'report_to' && {
        reportToConfig: {
          targetIdentityId: '',
          taskTitle: '',
          taskPromptTemplate: '',
        },
      }),
    };

    onChange([...callbacks, newCallback]);
  };

  const updateCallback = (index: number, callback: CreateCallbackRequest) => {
    const updated = [...callbacks];
    updated[index] = callback;
    onChange(updated);
  };

  const removeCallback = (index: number) => {
    onChange(callbacks.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="block text-sm font-medium text-surface-700">
            <Bell className="w-4 h-4 inline mr-2 text-amber-500" />
            {title}
          </div>
          <p className="text-xs text-surface-500 mt-0.5">{description}</p>
        </div>
        {!disabled && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addCallback('webhook')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <Globe className="w-3.5 h-3.5" />
              Webhook
            </button>
            <button
              type="button"
              onClick={() => addCallback('report_to')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-purple-200 text-purple-600 hover:bg-purple-50 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <Send className="w-3.5 h-3.5" />
              Report To
            </button>
          </div>
        )}
      </div>

      {callbacks.length === 0 ? (
        <div className="border-2 border-dashed border-surface-200 rounded-xl p-6 text-center">
          <Bell className="w-8 h-8 mx-auto text-surface-300 mb-2" />
          <p className="text-surface-500 text-sm">No callbacks configured</p>
          {!disabled && (
            <p className="text-surface-400 text-xs mt-1">
              Add a webhook or report-to callback to trigger actions on
              completion
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {callbacks.map((callback, index) => (
            <CallbackItem
              key={`${callback.type}-${index}`}
              callback={callback}
              index={index}
              onUpdate={updateCallback}
              onRemove={removeCallback}
              identities={identities}
              disabled={disabled}
            />
          ))}
        </div>
      )}
    </div>
  );
}
