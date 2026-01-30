import type { Callback } from '../../../../domain/callback/callback.entity.js';
import {
  Identity,
  type IdentityProps,
} from '../../../../domain/identity/identity.aggregate.js';
import { IdentityId } from '../../../../domain/identity/value-objects/identity-id.js';
import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import { Description } from '../../../../domain/shared/value-objects/description.js';
import { Name } from '../../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../../domain/shared/value-objects/prompt-content.js';
import { SkillId } from '../../../../domain/skill/value-objects/skill-id.js';
import { SubAgentId } from '../../../../domain/subagent/value-objects/subagent-id.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { IdentityDto } from '../dtos/identity.dto.js';
import { callbacksToDto, dtoToCallbacks } from './callback.mapper.js';

export function identityToDto(identity: Identity): IdentityDto {
  return {
    id: identity.id.value,
    name: identity.name.value,
    description: identity.description.value,
    content: identity.content.value,
    subAgentRefs: identity.subAgentRefs.map((ref) => ref.value),
    skillRefs: identity.skillRefs.map((ref) => ref.value),
    defaultCallbacks: callbacksToDto(identity.defaultCallbacks),
  };
}

export function dtoToIdentity(
  dto: IdentityDto,
): Result<Identity, DomainError | MappingError> {
  const idResult = IdentityId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const nameResult = Name.create(dto.name);
  if (!isOk(nameResult)) return nameResult;

  const descriptionResult = Description.create(dto.description);
  if (!isOk(descriptionResult)) return descriptionResult;

  const contentResult = PromptContent.create(dto.content);
  if (!isOk(contentResult)) return contentResult;

  const subAgentRefs: SubAgentId[] = [];
  for (const subAgentRefId of dto.subAgentRefs) {
    const subAgentIdResult = SubAgentId.create(subAgentRefId);
    if (!isOk(subAgentIdResult)) return subAgentIdResult;
    subAgentRefs.push(subAgentIdResult.value);
  }

  const skillRefs: SkillId[] = [];
  for (const skillRefId of dto.skillRefs) {
    const skillIdResult = SkillId.create(skillRefId);
    if (!isOk(skillIdResult)) return skillIdResult;
    skillRefs.push(skillIdResult.value);
  }

  // Handle backwards compatibility - defaultCallbacks might not exist in older data
  let defaultCallbacks: Callback[] = [];
  if (dto.defaultCallbacks && dto.defaultCallbacks.length > 0) {
    const callbacksResult = dtoToCallbacks(dto.defaultCallbacks);
    if (!isOk(callbacksResult)) return callbacksResult;
    defaultCallbacks = callbacksResult.value;
  }

  const props: IdentityProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    subAgentRefs,
    skillRefs,
    defaultCallbacks,
  };

  return Identity.create(props);
}

export function identitiesToDto(
  identities: readonly Identity[],
): IdentityDto[] {
  return identities.map(identityToDto);
}

export function dtoToIdentities(
  dtos: IdentityDto[],
): Result<Identity[], DomainError | MappingError> {
  const identities: Identity[] = [];
  for (const dto of dtos) {
    const result = dtoToIdentity(dto);
    if (!isOk(result)) {
      return result;
    }
    identities.push(result.value);
  }
  return ok(identities);
}
