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
import type { PermissionMode } from '../shared/value-objects/permission-mode.js';
import type { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { ToolList } from '../shared/value-objects/tool-list.js';
import type { SkillId } from '../skill/value-objects/skill-id.js';
import type { SubAgentId } from './value-objects/subagent-id.js';

export interface SubAgentProps {
  id: SubAgentId;
  name: Name;
  description: Description;
  content: PromptContent;
  allowedTools: ToolList | undefined;
  disallowedTools: ToolList | undefined;
  model: Model | undefined;
  permissionMode: PermissionMode | undefined;
  skillRefs: SkillId[] | undefined;
  hooks: Hook[] | undefined;
}

export class SubAgent extends AggregateRoot<SubAgentId> {
  private readonly _name: Name;
  private readonly _description: Description;
  private readonly _content: PromptContent;
  private readonly _allowedTools: ToolList | undefined;
  private readonly _disallowedTools: ToolList | undefined;
  private readonly _model: Model | undefined;
  private readonly _permissionMode: PermissionMode | undefined;
  private readonly _skillRefs: SkillId[];
  private readonly _hooks: Hook[];

  private constructor(props: SubAgentProps) {
    super(props.id);
    this._name = props.name;
    this._description = props.description;
    this._content = props.content;
    this._allowedTools = props.allowedTools;
    this._disallowedTools = props.disallowedTools;
    this._model = props.model;
    this._permissionMode = props.permissionMode;
    this._skillRefs = props.skillRefs ?? [];
    this._hooks = props.hooks ?? [];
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

  get allowedTools(): ToolList | undefined {
    return this._allowedTools;
  }

  get disallowedTools(): ToolList | undefined {
    return this._disallowedTools;
  }

  get model(): Model | undefined {
    return this._model;
  }

  get permissionMode(): PermissionMode | undefined {
    return this._permissionMode;
  }

  get skillRefs(): readonly SkillId[] {
    return this._skillRefs;
  }

  get hooks(): readonly Hook[] {
    return this._hooks;
  }

  static create(props: SubAgentProps): Result<SubAgent, DomainError> {
    if (props.allowedTools && props.disallowedTools) {
      for (const tool of props.allowedTools.tools) {
        if (props.disallowedTools.contains(tool)) {
          return err(
            new BusinessRuleError(
              'tool_conflict',
              `Tool "${tool}" cannot be both allowed and disallowed`,
            ),
          );
        }
      }
    }

    if (props.permissionMode?.isBypassPermissions() && !props.model) {
      return err(
        new BusinessRuleError(
          'bypass_requires_model',
          'bypassPermissions mode requires an explicit model to be set',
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

    return ok(new SubAgent(props));
  }

  hasHookAt(location: string): boolean {
    return this._hooks.some((hook) => hook.location.value === location);
  }

  hasSkillRef(skillId: SkillId): boolean {
    return this._skillRefs.some((ref) => ref.equals(skillId));
  }
}
