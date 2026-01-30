import type { Hook } from '../hook/hook.entity.js';
import { AggregateRoot } from '../shared/aggregate-root.base.js';
import {
  BusinessRuleError,
  type DomainError,
  DuplicateEntryError,
} from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { Description } from '../shared/value-objects/description.js';
import type { Model } from '../shared/value-objects/model.js';
import type { Name } from '../shared/value-objects/name.js';
import type { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { ToolList } from '../shared/value-objects/tool-list.js';
import type { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import type { SkillId } from './value-objects/skill-id.js';

export interface SkillProps {
  id: SkillId;
  name: Name;
  description: Description;
  content: PromptContent;
  context: PromptContent | undefined;
  disableModelInvocation: boolean | undefined;
  allowedTools: ToolList | undefined;
  model: Model | undefined;
  agentRef: SubAgentId | undefined;
  hooks: Hook[] | undefined;
  userInvocable: boolean | undefined;
}

export class Skill extends AggregateRoot<SkillId> {
  private readonly _name: Name;
  private readonly _description: Description;
  private readonly _content: PromptContent;
  private readonly _context: PromptContent | undefined;
  private readonly _disableModelInvocation: boolean;
  private readonly _allowedTools: ToolList | undefined;
  private readonly _model: Model | undefined;
  private readonly _agentRef: SubAgentId | undefined;
  private readonly _hooks: Hook[];
  private readonly _userInvocable: boolean;

  private constructor(props: SkillProps) {
    super(props.id);
    this._name = props.name;
    this._description = props.description;
    this._content = props.content;
    this._context = props.context;
    this._disableModelInvocation = props.disableModelInvocation ?? false;
    this._allowedTools = props.allowedTools;
    this._model = props.model;
    this._agentRef = props.agentRef;
    this._hooks = props.hooks ?? [];
    this._userInvocable = props.userInvocable ?? false;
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

  get context(): PromptContent | undefined {
    return this._context;
  }

  get disableModelInvocation(): boolean {
    return this._disableModelInvocation;
  }

  get allowedTools(): ToolList | undefined {
    return this._allowedTools;
  }

  get model(): Model | undefined {
    return this._model;
  }

  get agentRef(): SubAgentId | undefined {
    return this._agentRef;
  }

  get hooks(): readonly Hook[] {
    return this._hooks;
  }

  get userInvocable(): boolean {
    return this._userInvocable;
  }

  static create(props: SkillProps): Result<Skill, DomainError> {
    if (props.agentRef && props.model) {
      return err(
        new BusinessRuleError(
          'skill_agent_or_model',
          'Skill cannot have both agentRef and model set',
        ),
      );
    }

    if (props.disableModelInvocation && props.model) {
      return err(
        new BusinessRuleError(
          'skill_model_disabled',
          'Cannot set model when disableModelInvocation is true',
        ),
      );
    }

    const hookLocations = new Set<string>();
    for (const hook of props.hooks ?? []) {
      const locationKey = hook.location.value;
      if (hookLocations.has(locationKey)) {
        return err(
          new DuplicateEntryError(
            'hooks',
            `Duplicate hook location: ${locationKey}`,
          ),
        );
      }
      hookLocations.add(locationKey);
    }

    return ok(new Skill(props));
  }

  hasHookAt(location: string): boolean {
    return this._hooks.some((hook) => hook.location.value === location);
  }
}
