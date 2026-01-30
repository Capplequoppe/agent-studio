import { InvalidEnumValueError } from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

export const PERMISSION_MODES = [
  'default',
  'acceptEdits',
  'dontAsk',
  'bypassPermissions',
  'plan',
] as const;
export type PermissionModeType = (typeof PERMISSION_MODES)[number];

interface PermissionModeProps {
  value: PermissionModeType;
}

export class PermissionMode extends ValueObject<PermissionModeProps> {
  private constructor(props: PermissionModeProps) {
    super(props);
  }

  get value(): PermissionModeType {
    return this.props.value;
  }

  static create(value: string): Result<PermissionMode, InvalidEnumValueError> {
    if (!PERMISSION_MODES.includes(value as PermissionModeType)) {
      return err(
        new InvalidEnumValueError('permissionMode', value, PERMISSION_MODES),
      );
    }

    return ok(new PermissionMode({ value: value as PermissionModeType }));
  }

  static default(): PermissionMode {
    return new PermissionMode({ value: 'default' });
  }

  static acceptEdits(): PermissionMode {
    return new PermissionMode({ value: 'acceptEdits' });
  }

  static dontAsk(): PermissionMode {
    return new PermissionMode({ value: 'dontAsk' });
  }

  static bypassPermissions(): PermissionMode {
    return new PermissionMode({ value: 'bypassPermissions' });
  }

  static plan(): PermissionMode {
    return new PermissionMode({ value: 'plan' });
  }

  isDefault(): boolean {
    return this.props.value === 'default';
  }

  isBypassPermissions(): boolean {
    return this.props.value === 'bypassPermissions';
  }

  override toString(): string {
    return this.props.value;
  }
}
