import { Entity } from '../shared/entity.base.js';
import {
  BusinessRuleError,
  type DomainError,
} from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { HookId } from './value-objects/hook-id.js';
import type { HookLocation } from './value-objects/hook-location.js';
import type { HookType } from './value-objects/hook-type.js';

export interface HookProps {
  id: HookId;
  location: HookLocation;
  type: HookType;
  command: string | undefined;
  prompt: PromptContent | undefined;
}

export class Hook extends Entity<HookId> {
  private readonly _location: HookLocation;
  private readonly _type: HookType;
  private readonly _command: string | undefined;
  private readonly _prompt: PromptContent | undefined;

  private constructor(props: HookProps) {
    super(props.id);
    this._location = props.location;
    this._type = props.type;
    this._command = props.command;
    this._prompt = props.prompt;
  }

  get location(): HookLocation {
    return this._location;
  }

  get type(): HookType {
    return this._type;
  }

  get command(): string | undefined {
    return this._command;
  }

  get prompt(): PromptContent | undefined {
    return this._prompt;
  }

  static create(props: HookProps): Result<Hook, DomainError> {
    if (props.type.isPrompt() && !props.prompt) {
      return err(
        new BusinessRuleError(
          'hook_prompt_required',
          'Prompt hooks must have a prompt field',
        ),
      );
    }

    if (props.type.isCommand() && !props.command) {
      return err(
        new BusinessRuleError(
          'hook_command_required',
          'Command hooks must have a command field',
        ),
      );
    }

    if (props.type.isCommand() && props.location.isSessionLifecycleEvent()) {
      return err(
        new BusinessRuleError(
          'command_hook_not_allowed_at_session_lifecycle',
          `Command hooks are not allowed at session lifecycle events (${props.location.value})`,
        ),
      );
    }

    return ok(new Hook(props));
  }
}
