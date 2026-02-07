import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_STATUSES = ['draft', 'active', 'completed', 'cancelled'] as const;

export type EpicStatusType = (typeof VALID_STATUSES)[number];

interface EpicStatusProps {
  value: EpicStatusType;
}

export class EpicStatus extends ValueObject<EpicStatusProps> {
  private constructor(props: EpicStatusProps) {
    super(props);
  }

  get value(): EpicStatusType {
    return this.props.value;
  }

  get isDraft(): boolean {
    return this.props.value === 'draft';
  }

  get isActive(): boolean {
    return this.props.value === 'active';
  }

  get isCompleted(): boolean {
    return this.props.value === 'completed';
  }

  get isCancelled(): boolean {
    return this.props.value === 'cancelled';
  }

  get isTerminal(): boolean {
    return this.isCompleted || this.isCancelled;
  }

  get canActivate(): boolean {
    return this.isDraft;
  }

  get canComplete(): boolean {
    return this.isActive;
  }

  get canCancel(): boolean {
    return !this.isTerminal;
  }

  static draft(): EpicStatus {
    return new EpicStatus({ value: 'draft' });
  }

  static active(): EpicStatus {
    return new EpicStatus({ value: 'active' });
  }

  static completed(): EpicStatus {
    return new EpicStatus({ value: 'completed' });
  }

  static cancelled(): EpicStatus {
    return new EpicStatus({ value: 'cancelled' });
  }

  static create(value: string): Result<EpicStatus, InvalidEnumValueError> {
    if (!VALID_STATUSES.includes(value as EpicStatusType)) {
      return err(
        new InvalidEnumValueError('epicStatus', value, [...VALID_STATUSES]),
      );
    }
    return ok(new EpicStatus({ value: value as EpicStatusType }));
  }

  override toString(): string {
    return this.props.value;
  }
}
