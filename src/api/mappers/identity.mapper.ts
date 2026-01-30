import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { IdentityResponseDto } from '../dto/identity.dto.js';
import { callbacksToResponseDto } from './callback.mapper.js';

export function identityToResponseDto(identity: Identity): IdentityResponseDto {
  return {
    id: identity.id.value,
    name: identity.name.value,
    description: identity.description.value,
    content: identity.content.value,
    subAgentRefs: identity.subAgentRefs.map((ref) => ref.value),
    skillRefs: identity.skillRefs.map((ref) => ref.value),
    defaultCallbacks: callbacksToResponseDto(identity.defaultCallbacks),
  };
}
