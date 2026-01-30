import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import { Description } from '../../../../domain/shared/value-objects/description.js';
import { Model } from '../../../../domain/shared/value-objects/model.js';
import { Name } from '../../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../../domain/shared/value-objects/prompt-content.js';
import { ToolList } from '../../../../domain/shared/value-objects/tool-list.js';
import {
  Skill,
  type SkillProps,
} from '../../../../domain/skill/skill.aggregate.js';
import { SkillId } from '../../../../domain/skill/value-objects/skill-id.js';
import { SubAgentId } from '../../../../domain/subagent/value-objects/subagent-id.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { ModelDto, SkillDto } from '../dtos/skill.dto.js';
import { dtoToHooks, hooksToDto } from './hook.mapper.js';

export function skillToDto(skill: Skill): SkillDto {
  return {
    id: skill.id.value,
    name: skill.name.value,
    description: skill.description.value,
    content: skill.content.value,
    context: skill.context?.value ?? null,
    disableModelInvocation: skill.disableModelInvocation,
    allowedTools: skill.allowedTools ? [...skill.allowedTools.tools] : null,
    model: skill.model ? modelToDto(skill.model) : null,
    agentRef: skill.agentRef?.value ?? null,
    hooks: hooksToDto(skill.hooks),
    userInvocable: skill.userInvocable,
  };
}

function modelToDto(model: Model): ModelDto {
  return {
    name: model.name,
    version: model.version ?? null,
  };
}

export function dtoToSkill(
  dto: SkillDto,
): Result<Skill, DomainError | MappingError> {
  const idResult = SkillId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const nameResult = Name.create(dto.name);
  if (!isOk(nameResult)) return nameResult;

  const descriptionResult = Description.create(dto.description);
  if (!isOk(descriptionResult)) return descriptionResult;

  const contentResult = PromptContent.create(dto.content);
  if (!isOk(contentResult)) return contentResult;

  let context: PromptContent | undefined;
  if (dto.context !== null) {
    const contextResult = PromptContent.create(dto.context);
    if (!isOk(contextResult)) return contextResult;
    context = contextResult.value;
  }

  let allowedTools: ToolList | undefined;
  if (dto.allowedTools !== null) {
    const toolsResult = ToolList.create(dto.allowedTools);
    if (!isOk(toolsResult)) return toolsResult;
    allowedTools = toolsResult.value;
  }

  let model: Model | undefined;
  if (dto.model !== null) {
    const modelResult = Model.create(
      dto.model.name,
      dto.model.version ?? undefined,
    );
    if (!isOk(modelResult)) return modelResult;
    model = modelResult.value;
  }

  let agentRef: SubAgentId | undefined;
  if (dto.agentRef !== null) {
    const agentRefResult = SubAgentId.create(dto.agentRef);
    if (!isOk(agentRefResult)) return agentRefResult;
    agentRef = agentRefResult.value;
  }

  const hooksResult = dtoToHooks(dto.hooks);
  if (!isOk(hooksResult)) return hooksResult;

  const props: SkillProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    context,
    disableModelInvocation: dto.disableModelInvocation,
    allowedTools,
    model,
    agentRef,
    hooks: hooksResult.value,
    userInvocable: dto.userInvocable,
  };

  return Skill.create(props);
}

export function skillsToDto(skills: readonly Skill[]): SkillDto[] {
  return skills.map(skillToDto);
}

export function dtoToSkills(
  dtos: SkillDto[],
): Result<Skill[], DomainError | MappingError> {
  const skills: Skill[] = [];
  for (const dto of dtos) {
    const result = dtoToSkill(dto);
    if (!isOk(result)) {
      return result;
    }
    skills.push(result.value);
  }
  return ok(skills);
}
