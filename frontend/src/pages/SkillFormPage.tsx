import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { skillsApi } from '../api/client';
import type { CreateSkillRequest, ModelDto } from '../types';

const MODEL_OPTIONS = ['sonnet', 'opus', 'haiku', 'inherit'];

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

export function SkillFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = id !== 'new';
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<CreateSkillRequest>({
    name: '',
    description: '',
    content: '',
    context: '',
    disableModelInvocation: false,
    allowedTools: [],
    userInvocable: false,
  });

  const [selectedModel, setSelectedModel] = useState<string>('');

  const { data: existingSkill } = useQuery({
    queryKey: ['skill', id],
    queryFn: () => {
      if (!id) throw new Error('ID is required');
      return skillsApi.getById(id);
    },
    enabled: isEditing && !!id,
  });

  useEffect(() => {
    if (existingSkill) {
      setFormData({
        name: existingSkill.name,
        description: existingSkill.description,
        content: existingSkill.content,
        context: existingSkill.context || '',
        disableModelInvocation: existingSkill.disableModelInvocation,
        allowedTools: existingSkill.allowedTools,
        userInvocable: existingSkill.userInvocable,
      });
      if (existingSkill.model) {
        setSelectedModel(existingSkill.model.name);
      }
    }
  }, [existingSkill]);

  const createMutation = useMutation({
    mutationFn: skillsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      navigate('/skills');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: CreateSkillRequest) => {
      if (!id) throw new Error('ID is required');
      return skillsApi.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['skill', id] });
      navigate('/skills');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload: CreateSkillRequest = {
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

  const toggleTool = (tool: string) => {
    setFormData((prev) => {
      const currentTools = prev.allowedTools ?? [];
      const isIncluded = currentTools.includes(tool);
      const newAllowedTools = isIncluded
        ? currentTools.filter((t) => t !== tool)
        : [...currentTools, tool];
      return {
        ...prev,
        allowedTools: newAllowedTools,
      };
    });
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto">
      <button
        type="button"
        onClick={() => navigate('/skills')}
        className="flex items-center gap-2 text-surface-600 hover:text-surface-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Skills
      </button>

      <div className="card p-8">
        <h1 className="text-2xl font-bold text-surface-900 mb-6">
          {isEditing ? 'Edit Skill' : 'Create New Skill'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label
                htmlFor="skill-name"
                className="block text-sm font-medium text-surface-700 mb-2"
              >
                Name
              </label>
              <input
                id="skill-name"
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., code-reviewer"
                className="input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="skill-model"
                className="block text-sm font-medium text-surface-700 mb-2"
              >
                Model
              </label>
              <select
                id="skill-model"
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
              htmlFor="skill-description"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Description
            </label>
            <input
              id="skill-description"
              type="text"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="What does this skill do?"
              className="input"
              required
            />
          </div>

          <div>
            <label
              htmlFor="skill-content"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Skill Content (Prompt)
            </label>
            <textarea
              id="skill-content"
              value={formData.content}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, content: e.target.value }))
              }
              placeholder="Define what this skill does and how it should behave..."
              className="input min-h-[150px] resize-y"
              required
            />
          </div>

          <div>
            <label
              htmlFor="skill-context"
              className="block text-sm font-medium text-surface-700 mb-2"
            >
              Context (Optional)
            </label>
            <textarea
              id="skill-context"
              value={formData.context}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, context: e.target.value }))
              }
              placeholder="Additional context to provide when this skill is invoked..."
              className="input min-h-[100px] resize-y"
            />
          </div>

          {/* Allowed Tools */}
          <div>
            <div className="block text-sm font-medium text-surface-700 mb-3">
              <Wrench className="w-4 h-4 inline mr-2 text-surface-500" />
              Allowed Tools
            </div>
            <div className="flex flex-wrap gap-2">
              {COMMON_TOOLS.map((tool) => (
                <button
                  key={tool}
                  type="button"
                  onClick={() => toggleTool(tool)}
                  className={`px-4 py-2 rounded-lg border-2 transition-all ${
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

          {/* Toggles */}
          <div className="flex gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.userInvocable}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    userInvocable: e.target.checked,
                  }))
                }
                className="w-5 h-5 rounded border-surface-300 text-primary-500 focus:ring-primary-500"
              />
              <span className="text-surface-700">User Invocable</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.disableModelInvocation}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    disableModelInvocation: e.target.checked,
                  }))
                }
                className="w-5 h-5 rounded border-surface-300 text-primary-500 focus:ring-primary-500"
              />
              <span className="text-surface-700">Disable Model Invocation</span>
            </label>
          </div>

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
                  : 'Create Skill'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/skills')}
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
