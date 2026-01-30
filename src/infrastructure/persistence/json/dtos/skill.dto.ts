import type { ModelName } from '../../../../domain/shared/value-objects/model.js';
import type { HookDto } from './hook.dto.js';

export interface SkillDto {
  id: string;
  name: string;
  description: string;
  content: string;
  context: string | null;
  disableModelInvocation: boolean;
  allowedTools: string[] | null;
  model: ModelDto | null;
  agentRef: string | null;
  hooks: HookDto[];
  userInvocable: boolean;
}

export interface ModelDto {
  name: ModelName;
  version: string | null;
}
