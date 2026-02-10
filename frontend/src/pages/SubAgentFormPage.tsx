import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Sparkles, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { skillsApi, subAgentsApi } from '../api/client';
import type { CreateSubAgentRequest, ModelDto } from '../types';

const MODEL_OPTIONS = ['sonnet', 'opus', 'haiku', 'inherit'];
const PERMISSION_MODES = [
  'default',
  'acceptEdits',
  'dontAsk',
  'bypassPermissions',
  'plan',
];

const COMMON_TOOLS = [
  'Read',
  'Write',
  'Edit',
  'Grep',
  'Glob',
  'Bash',
  'WebFetch',
  'WebSearch',
];

export function SubAgentFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<CreateSubAgentRequest>({
    name: '',
    description: '',
    content: '',
    allowedTools: [],
    disallowedTools: [],
    permissionMode: 'default',
    skillRefs: [],
  });

  const [selectedModel, setSelectedModel] = useState<string>('');

  const { data: existingSubAgent } = useQuery({
    queryKey: ['subAgent', id],
    queryFn: () => {
      if (!id) throw new Error('ID is required');
      return subAgentsApi.getById(id);
    },
    enabled: isEditing && !!id,
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  useEffect(() => {
    if (existingSubAgent) {
      setFormData({
        name: existingSubAgent.name,
        description: existingSubAgent.description,
        content: existingSubAgent.content,
        allowedTools: existingSubAgent.allowedTools,
        disallowedTools: existingSubAgent.disallowedTools,
        permissionMode: existingSubAgent.permissionMode || 'default',
        skillRefs: existingSubAgent.skillRefs,
      });
      if (existingSubAgent.model) {
        setSelectedModel(existingSubAgent.model.name);
      }
    }
  }, [existingSubAgent]);

  const createMutation = useMutation({
    mutationFn: subAgentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subAgents'] });
      navigate('/subagents');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: CreateSubAgentRequest) => {
      if (!id) throw new Error('ID is required');
      return subAgentsApi.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subAgents'] });
      queryClient.invalidateQueries({ queryKey: ['subAgent', id] });
      navigate('/subagents');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CreateSubAgentRequest = {
      ...formData,
      ...(selectedModel && {
        model: { name: selectedModel, version: undefined } as ModelDto,
      }),
    };
    if (isEditing) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  };

  const toggleAllowedTool = (tool: string) => {
    setFormData((prev) => {
      const currentAllowed = prev.allowedTools ?? [];
      const isIncluded = currentAllowed.includes(tool);
      const newAllowedTools = isIncluded
        ? currentAllowed.filter((t) => t !== tool)
        : [...currentAllowed, tool];
      const currentDisallowed = prev.disallowedTools ?? [];
      const newDisallowedTools = currentDisallowed.filter((t) => t !== tool);
      return {
        ...prev,
        allowedTools: newAllowedTools,
        disallowedTools: newDisallowedTools,
      };
    });
  };

  const toggleDisallowedTool = (tool: string) => {
    setFormData((prev) => {
      const currentDisallowed = prev.disallowedTools ?? [];
      const isIncluded = currentDisallowed.includes(tool);
      const newDisallowedTools = isIncluded
        ? currentDisallowed.filter((t) => t !== tool)
        : [...currentDisallowed, tool];
      const currentAllowed = prev.allowedTools ?? [];
      const newAllowedTools = currentAllowed.filter((t) => t !== tool);
      return {
        ...prev,
        disallowedTools: newDisallowedTools,
        allowedTools: newAllowedTools,
      };
    });
  };

  const toggleSkillRef = (skillId: string) => {
    setFormData((prev) => {
      const currentSkills = prev.skillRefs ?? [];
      const isIncluded = currentSkills.includes(skillId);
      const newSkillRefs = isIncluded
        ? currentSkills.filter((id) => id !== skillId)
        : [...currentSkills, skillId];
      return {
        ...prev,
        skillRefs: newSkillRefs,
      };
    });
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto">
      <button
        type="button"
        onClick={() => navigate('/subagents')}
        className="flex items-center gap-2 text-surface-600 hover:text-surface-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to SubAgents
      </button>

      <div className="card p-8">
        <h1 className="text-2xl font-bold text-surface-900 mb-6">
          {isEditing ? 'Edit SubAgent' : 'Create New SubAgent'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="subagent-name"
                className="block text-sm font-medium text-surface-700 mb-2"
              >
                Name
              </label>
              <input
                id="subagent-name"
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., security-auditor"
                className="input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="subagent-model"
                className="block text-sm font-medium text-surface-700 mb-2"
              >
                Model
              </label>
              <select
                id="subagent-model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="input"
              >
                <option value="">Inherit from parent</option>
                {MODEL_OPTIONS.map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="subagent-description"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Description
            </label>
            <input
              id="subagent-description"
              type="text"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="What does this subagent specialize in?"
              className="input"
              required
            />
          </div>

          <div>
            <label
              htmlFor="subagent-content"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              System Prompt
            </label>
            <textarea
              id="subagent-content"
              value={formData.content}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="Define the subagent's behavior and expertise..."
              className="input min-h-[150px] resize-y"
              required
            />
          </div>

          <div>
            <label
              htmlFor="subagent-permission"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Permission Mode
            </label>
            <select
              id="subagent-permission"
              value={formData.permissionMode}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  permissionMode: e.target.value,
                }))
              }
              className="input"
            >
              {PERMISSION_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </select>
          </div>

          {/* Tool Permissions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="block text-sm font-medium text-surface-700 mb-3">
                <Wrench className="w-4 h-4 inline mr-2 text-emerald-500" />
                Allowed Tools
              </div>
              <div className="flex flex-wrap gap-2">
                {COMMON_TOOLS.map((tool) => (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleAllowedTool(tool)}
                    className={`px-3 py-1.5 rounded-lg border-2 text-sm transition-all ${
                      (formData.allowedTools ?? []).includes(tool)
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                        : 'border-surface-200 hover:border-surface-300 text-surface-600'
                    }`}
                  >
                    {tool}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="block text-sm font-medium text-surface-700 mb-3">
                <Wrench className="w-4 h-4 inline mr-2 text-red-500" />
                Disallowed Tools
              </div>
              <div className="flex flex-wrap gap-2">
                {COMMON_TOOLS.map((tool) => (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleDisallowedTool(tool)}
                    className={`px-3 py-1.5 rounded-lg border-2 text-sm transition-all ${
                      (formData.disallowedTools ?? []).includes(tool)
                        ? 'border-red-400 bg-red-50 text-red-700'
                        : 'border-surface-200 hover:border-surface-300 text-surface-600'
                    }`}
                  >
                    {tool}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Skills Selection */}
          {skills.length > 0 && (
            <div>
              <div className="block text-sm font-medium text-surface-700 mb-3">
                <Sparkles className="w-4 h-4 inline mr-2 text-amber-500" />
                Assigned Skills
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
                  : 'Create SubAgent'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/subagents')}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
