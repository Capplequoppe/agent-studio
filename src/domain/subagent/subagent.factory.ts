import type { Hook } from '../hook/hook.entity.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import type { Model } from '../shared/value-objects/model.js';
import { Name } from '../shared/value-objects/name.js';
import type { PermissionMode } from '../shared/value-objects/permission-mode.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { ToolList } from '../shared/value-objects/tool-list.js';
import type { SkillId } from '../skill/value-objects/skill-id.js';
import { SubAgent, type SubAgentProps } from './subagent.aggregate.js';
import { SubAgentId } from './value-objects/subagent-id.js';

export interface CreateSubAgentInput {
  id?: string;
  name: string;
  description: string;
  content: string;
  allowedTools?: string[];
  disallowedTools?: string[];
  model?: Model;
  permissionMode?: PermissionMode;
  skillRefs?: SkillId[];
  hooks?: Hook[];
}

export function createSubAgent(
  input: CreateSubAgentInput,
): Result<SubAgent, DomainError> {
  const idResult = input.id
    ? SubAgentId.create(input.id)
    : ok(SubAgentId.generate());
  if (!idResult.ok) return idResult;

  const nameResult = Name.create(input.name);
  if (!nameResult.ok) return nameResult;

  const descriptionResult = Description.create(input.description);
  if (!descriptionResult.ok) return descriptionResult;

  const contentResult = PromptContent.create(input.content);
  if (!contentResult.ok) return contentResult;

  let allowedTools: ToolList | undefined;
  if (input.allowedTools) {
    const toolsResult = ToolList.create(input.allowedTools, 'allowedTools');
    if (!toolsResult.ok) return toolsResult;
    allowedTools = toolsResult.value;
  }

  let disallowedTools: ToolList | undefined;
  if (input.disallowedTools) {
    const toolsResult = ToolList.create(
      input.disallowedTools,
      'disallowedTools',
    );
    if (!toolsResult.ok) return toolsResult;
    disallowedTools = toolsResult.value;
  }

  const props: SubAgentProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    allowedTools,
    disallowedTools,
    model: input.model,
    permissionMode: input.permissionMode,
    skillRefs: input.skillRefs,
    hooks: input.hooks,
  };

  return SubAgent.create(props);
}

export function reconstituteSubAgent(
  props: SubAgentProps,
): Result<SubAgent, DomainError> {
  return SubAgent.create(props);
}
