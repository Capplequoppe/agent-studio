import type { HookLocationType } from '../../../../domain/hook/value-objects/hook-location.js';
import type { HookTypeValue } from '../../../../domain/hook/value-objects/hook-type.js';

export interface HookDto {
  id: string;
  location: HookLocationType;
  type: HookTypeValue;
  command: string | null;
  prompt: string | null;
}
