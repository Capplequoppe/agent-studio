import type { Skill } from '../../domain/skill/skill.aggregate.js';
import type { ModelDto, SkillResponseDto } from '../dto/skill.dto.js';
import { hookToResponseDto } from './hook.mapper.js';

export function skillToResponseDto(skill: Skill): SkillResponseDto {
  const result: SkillResponseDto = {
    id: skill.id.value,
    name: skill.name.value,
    description: skill.description.value,
    content: skill.content.value,
    disableModelInvocation: skill.disableModelInvocation,
    allowedTools: skill.allowedTools?.tools
      ? [...skill.allowedTools.tools]
      : [],
    hooks: skill.hooks.map(hookToResponseDto),
    userInvocable: skill.userInvocable,
  };

  if (skill.context) {
    result.context = skill.context.value;
  }

  if (skill.model) {
    const model: ModelDto = {
      name: skill.model.name,
    };
    if (skill.model.version) {
      model.version = skill.model.version;
    }
    result.model = model;
  }

  if (skill.agentRef) {
    result.agentRef = skill.agentRef.value;
  }

  return result;
}
