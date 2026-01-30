import type { Callback } from '../callback/callback.entity.js';
import { AggregateRoot } from '../shared/aggregate-root.base.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import type { Description } from '../shared/value-objects/description.js';
import type { Name } from '../shared/value-objects/name.js';
import type { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { SkillId } from '../skill/value-objects/skill-id.js';
import type { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import type { IdentityId } from './value-objects/identity-id.js';

export interface IdentityProps {
  id: IdentityId;
  name: Name;
  description: Description;
  content: PromptContent;
  subAgentRefs: SubAgentId[] | undefined;
  skillRefs: SkillId[] | undefined;
  defaultCallbacks: Callback[] | undefined;
}

export class Identity extends AggregateRoot<IdentityId> {
  private readonly _name: Name;
  private readonly _description: Description;
  private readonly _content: PromptContent;
  private readonly _subAgentRefs: SubAgentId[];
  private readonly _skillRefs: SkillId[];
  private readonly _defaultCallbacks: Callback[];

  private constructor(props: IdentityProps) {
    super(props.id);
    this._name = props.name;
    this._description = props.description;
    this._content = props.content;
    this._subAgentRefs = props.subAgentRefs ?? [];
    this._skillRefs = props.skillRefs ?? [];
    this._defaultCallbacks = props.defaultCallbacks ?? [];
  }

  get name(): Name {
    return this._name;
  }

  get description(): Description {
    return this._description;
  }

  get content(): PromptContent {
    return this._content;
  }

  get subAgentRefs(): readonly SubAgentId[] {
    return this._subAgentRefs;
  }

  get skillRefs(): readonly SkillId[] {
    return this._skillRefs;
  }

  get defaultCallbacks(): readonly Callback[] {
    return this._defaultCallbacks;
  }

  static create(props: IdentityProps): Result<Identity, DomainError> {
    return ok(new Identity(props));
  }

  hasSubAgentRef(subAgentId: SubAgentId): boolean {
    return this._subAgentRefs.some((ref) => ref.equals(subAgentId));
  }

  hasSkillRef(skillId: SkillId): boolean {
    return this._skillRefs.some((ref) => ref.equals(skillId));
  }
}
