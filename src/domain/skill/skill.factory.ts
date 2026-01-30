import type { Hook } from '../hook/hook.entity.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import type { Model } from '../shared/value-objects/model.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { ToolList } from '../shared/value-objects/tool-list.js';
import type { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { Skill, type SkillProps } from './skill.aggregate.js';
import { SkillId } from './value-objects/skill-id.js';

export interface CreateSkillInput {
  id?: string;
  name: string;
  description: string;
  content: string;
  context?: string;
  disableModelInvocation?: boolean;
  allowedTools?: string[];
  model?: Model;
  agentRef?: SubAgentId;
  hooks?: Hook[];
  userInvocable?: boolean;
}

export function createSkill(
  input: CreateSkillInput,
): Result<Skill, DomainError> {
  const idResult = input.id ? SkillId.create(input.id) : ok(SkillId.generate());
  if (!idResult.ok) return idResult;

  const nameResult = Name.create(input.name);
  if (!nameResult.ok) return nameResult;

  const descriptionResult = Description.create(input.description);
  if (!descriptionResult.ok) return descriptionResult;

  const contentResult = PromptContent.create(input.content);
  if (!contentResult.ok) return contentResult;

  let context: PromptContent | undefined;
  if (input.context) {
    const contextResult = PromptContent.create(input.context, 'context');
    if (!contextResult.ok) return contextResult;
    context = contextResult.value;
  }

  let allowedTools: ToolList | undefined;
  if (input.allowedTools) {
    const toolsResult = ToolList.create(input.allowedTools, 'allowedTools');
    if (!toolsResult.ok) return toolsResult;
    allowedTools = toolsResult.value;
  }

  const props: SkillProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    context,
    disableModelInvocation: input.disableModelInvocation,
    allowedTools,
    model: input.model,
    agentRef: input.agentRef,
    hooks: input.hooks,
    userInvocable: input.userInvocable,
  };

  return Skill.create(props);
}

export function reconstituteSkill(
  props: SkillProps,
): Result<Skill, DomainError> {
  return Skill.create(props);
}
