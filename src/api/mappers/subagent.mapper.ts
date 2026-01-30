import type { SubAgent } from '../../domain/subagent/subagent.aggregate.js';
import type { ModelDto } from '../dto/skill.dto.js';
import type { SubAgentResponseDto } from '../dto/subagent.dto.js';
import { hookToResponseDto } from './hook.mapper.js';

export function subAgentToResponseDto(subAgent: SubAgent): SubAgentResponseDto {
  const result: SubAgentResponseDto = {
    id: subAgent.id.value,
    name: subAgent.name.value,
    description: subAgent.description.value,
    content: subAgent.content.value,
    allowedTools: subAgent.allowedTools?.tools
      ? [...subAgent.allowedTools.tools]
      : [],
    disallowedTools: subAgent.disallowedTools?.tools
      ? [...subAgent.disallowedTools.tools]
      : [],
    skillRefs: subAgent.skillRefs.map((ref) => ref.value),
    hooks: subAgent.hooks.map(hookToResponseDto),
  };

  if (subAgent.model) {
    const model: ModelDto = {
      name: subAgent.model.name,
    };
    if (subAgent.model.version) {
      model.version = subAgent.model.version;
    }
    result.model = model;
  }

  if (subAgent.permissionMode) {
    result.permissionMode = subAgent.permissionMode.value;
  }

  return result;
}
