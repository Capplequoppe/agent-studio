import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import { Description } from '../../../../domain/shared/value-objects/description.js';
import { Model } from '../../../../domain/shared/value-objects/model.js';
import { Name } from '../../../../domain/shared/value-objects/name.js';
import { PermissionMode } from '../../../../domain/shared/value-objects/permission-mode.js';
import { PromptContent } from '../../../../domain/shared/value-objects/prompt-content.js';
import { ToolList } from '../../../../domain/shared/value-objects/tool-list.js';
import { SkillId } from '../../../../domain/skill/value-objects/skill-id.js';
import {
  SubAgent,
  type SubAgentProps,
} from '../../../../domain/subagent/subagent.aggregate.js';
import { SubAgentId } from '../../../../domain/subagent/value-objects/subagent-id.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { SubAgentDto } from '../dtos/subagent.dto.js';
import { dtoToHooks, hooksToDto } from './hook.mapper.js';

export function subAgentToDto(subAgent: SubAgent): SubAgentDto {
  return {
    id: subAgent.id.value,
    name: subAgent.name.value,
    description: subAgent.description.value,
    content: subAgent.content.value,
    allowedTools: subAgent.allowedTools
      ? [...subAgent.allowedTools.tools]
      : null,
    disallowedTools: subAgent.disallowedTools
      ? [...subAgent.disallowedTools.tools]
      : null,
    model: subAgent.model
      ? {
          name: subAgent.model.name,
          version: subAgent.model.version ?? null,
        }
      : null,
    permissionMode: subAgent.permissionMode?.value ?? null,
    skillRefs: subAgent.skillRefs.map((ref) => ref.value),
    hooks: hooksToDto(subAgent.hooks),
  };
}

export function dtoToSubAgent(
  dto: SubAgentDto,
): Result<SubAgent, DomainError | MappingError> {
  const idResult = SubAgentId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const nameResult = Name.create(dto.name);
  if (!isOk(nameResult)) return nameResult;

  const descriptionResult = Description.create(dto.description);
  if (!isOk(descriptionResult)) return descriptionResult;

  const contentResult = PromptContent.create(dto.content);
  if (!isOk(contentResult)) return contentResult;

  let allowedTools: ToolList | undefined;
  if (dto.allowedTools !== null) {
    const toolsResult = ToolList.create(dto.allowedTools);
    if (!isOk(toolsResult)) return toolsResult;
    allowedTools = toolsResult.value;
  }

  let disallowedTools: ToolList | undefined;
  if (dto.disallowedTools !== null) {
    const toolsResult = ToolList.create(dto.disallowedTools);
    if (!isOk(toolsResult)) return toolsResult;
    disallowedTools = toolsResult.value;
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

  let permissionMode: PermissionMode | undefined;
  if (dto.permissionMode !== null) {
    const permissionModeResult = PermissionMode.create(dto.permissionMode);
    if (!isOk(permissionModeResult)) return permissionModeResult;
    permissionMode = permissionModeResult.value;
  }

  const skillRefs: SkillId[] = [];
  for (const skillRefId of dto.skillRefs) {
    const skillIdResult = SkillId.create(skillRefId);
    if (!isOk(skillIdResult)) return skillIdResult;
    skillRefs.push(skillIdResult.value);
  }

  const hooksResult = dtoToHooks(dto.hooks);
  if (!isOk(hooksResult)) return hooksResult;

  const props: SubAgentProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    allowedTools,
    disallowedTools,
    model,
    permissionMode,
    skillRefs,
    hooks: hooksResult.value,
  };

  return SubAgent.create(props);
}

export function subAgentsToDto(subAgents: readonly SubAgent[]): SubAgentDto[] {
  return subAgents.map(subAgentToDto);
}

export function dtoToSubAgents(
  dtos: SubAgentDto[],
): Result<SubAgent[], DomainError | MappingError> {
  const subAgents: SubAgent[] = [];
  for (const dto of dtos) {
    const result = dtoToSubAgent(dto);
    if (!isOk(result)) {
      return result;
    }
    subAgents.push(result.value);
  }
  return ok(subAgents);
}
