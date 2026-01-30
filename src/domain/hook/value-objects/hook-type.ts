import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

export const HOOK_TYPES = ['prompt', 'command'] as const;
export type HookTypeValue = (typeof HOOK_TYPES)[number];

interface HookTypeProps {
  value: HookTypeValue;
}

export class HookType extends ValueObject<HookTypeProps> {
  private constructor(props: HookTypeProps) {
    super(props);
  }

  get value(): HookTypeValue {
    return this.props.value;
  }

  static create(value: string): Result<HookType, InvalidEnumValueError> {
    if (!HOOK_TYPES.includes(value as HookTypeValue)) {
      return err(new InvalidEnumValueError('hookType', value, HOOK_TYPES));
    }

    return ok(new HookType({ value: value as HookTypeValue }));
  }

  static prompt(): HookType {
    return new HookType({ value: 'prompt' });
  }

  static command(): HookType {
    return new HookType({ value: 'command' });
  }

  isPrompt(): boolean {
    return this.props.value === 'prompt';
  }

  isCommand(): boolean {
    return this.props.value === 'command';
  }

  override toString(): string {
    return this.props.value;
  }
}
