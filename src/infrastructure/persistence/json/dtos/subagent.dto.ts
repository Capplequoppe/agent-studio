import type { PermissionModeType } from '../../../../domain/shared/value-objects/permission-mode.js';
import type { HookDto } from './hook.dto.js';
import type { ModelDto } from './skill.dto.js';

export interface SubAgentDto {
  id: string;
  name: string;
  description: string;
  content: string;
  allowedTools: string[] | null;
  disallowedTools: string[] | null;
  model: ModelDto | null;
  permissionMode: PermissionModeType | null;
  skillRefs: string[];
  hooks: HookDto[];
}
