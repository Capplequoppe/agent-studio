import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

export const HOOK_LOCATIONS = [
  'SessionStart',
  'UserPromptSubmit',
  'PreToolUse',
  'PermissionRequest',
  'PostToolUse',
  'PostToolUseFailure',
  'SubagentStart',
  'SubagentStop',
  'Stop',
  'PreCompact',
  'SessionEnd',
  'Notification',
] as const;

export type HookLocationType = (typeof HOOK_LOCATIONS)[number];

const SESSION_LIFECYCLE_EVENTS: readonly HookLocationType[] = [
  'SessionStart',
  'SessionEnd',
];

interface HookLocationProps {
  value: HookLocationType;
}

export class HookLocation extends ValueObject<HookLocationProps> {
  private constructor(props: HookLocationProps) {
    super(props);
  }

  get value(): HookLocationType {
    return this.props.value;
  }

  static create(value: string): Result<HookLocation, InvalidEnumValueError> {
    if (!HOOK_LOCATIONS.includes(value as HookLocationType)) {
      return err(
        new InvalidEnumValueError('hookLocation', value, HOOK_LOCATIONS),
      );
    }

    return ok(new HookLocation({ value: value as HookLocationType }));
  }

  isSessionLifecycleEvent(): boolean {
    return SESSION_LIFECYCLE_EVENTS.includes(this.props.value);
  }

  override toString(): string {
    return this.props.value;
  }
}
