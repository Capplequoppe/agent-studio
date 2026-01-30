import type { CallbackDto } from './callback.dto.js';

export interface IdentityDto {
  id: string;
  name: string;
  description: string;
  content: string;
  subAgentRefs: string[];
  skillRefs: string[];
  defaultCallbacks: CallbackDto[];
}
