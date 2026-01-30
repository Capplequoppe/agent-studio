import type { Callback } from '../callback/callback.entity.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { SkillId } from '../skill/value-objects/skill-id.js';
import type { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { Identity, type IdentityProps } from './identity.aggregate.js';
import { IdentityId } from './value-objects/identity-id.js';

export interface CreateIdentityInput {
  id?: string;
  name: string;
  description: string;
  content: string;
  subAgentRefs?: SubAgentId[];
  skillRefs?: SkillId[];
  defaultCallbacks?: Callback[];
}

export function createIdentity(
  input: CreateIdentityInput,
): Result<Identity, DomainError> {
  const idResult = input.id
    ? IdentityId.create(input.id)
    : ok(IdentityId.generate());
  if (!idResult.ok) return idResult;

  const nameResult = Name.create(input.name);
  if (!nameResult.ok) return nameResult;

  const descriptionResult = Description.create(input.description);
  if (!descriptionResult.ok) return descriptionResult;

  const contentResult = PromptContent.create(input.content);
  if (!contentResult.ok) return contentResult;

  const props: IdentityProps = {
    id: idResult.value,
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    subAgentRefs: input.subAgentRefs,
    skillRefs: input.skillRefs,
    defaultCallbacks: input.defaultCallbacks,
  };

  return Identity.create(props);
}

export function reconstituteIdentity(
  props: IdentityProps,
): Result<Identity, DomainError> {
  return Identity.create(props);
}
