import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_STATUSES = [
  'draft',
  'ready',
  'in_progress',
  'completed',
  'failed',
  'blocked',
  'cancelled',
] as const;

export type WorkItemStatusType = (typeof VALID_STATUSES)[number];

interface WorkItemStatusProps {
  value: WorkItemStatusType;
}

export class WorkItemStatus extends ValueObject<WorkItemStatusProps> {
  private constructor(props: WorkItemStatusProps) {
    super(props);
  }

  get value(): WorkItemStatusType {
    return this.props.value;
  }

  get isDraft(): boolean {
    return this.props.value === 'draft';
  }

  get isReady(): boolean {
    return this.props.value === 'ready';
  }

  get isInProgress(): boolean {
    return this.props.value === 'in_progress';
  }

  get isCompleted(): boolean {
    return this.props.value === 'completed';
  }

  get isFailed(): boolean {
    return this.props.value === 'failed';
  }

  get isBlocked(): boolean {
    return this.props.value === 'blocked';
  }

  get isCancelled(): boolean {
    return this.props.value === 'cancelled';
  }

  get isTerminal(): boolean {
    return this.isCompleted || this.isFailed || this.isCancelled;
  }

  get canStart(): boolean {
    return this.isReady;
  }

  get canComplete(): boolean {
    return this.isInProgress;
  }

  get canFail(): boolean {
    return this.isInProgress;
  }

  get canCancel(): boolean {
    return !this.isTerminal;
  }

  get canBlock(): boolean {
    return this.isDraft || this.isReady;
  }

  get canUnblock(): boolean {
    return this.isBlocked;
  }

  static draft(): WorkItemStatus {
    return new WorkItemStatus({ value: 'draft' });
  }

  static ready(): WorkItemStatus {
    return new WorkItemStatus({ value: 'ready' });
  }

  static inProgress(): WorkItemStatus {
    return new WorkItemStatus({ value: 'in_progress' });
  }

  static completed(): WorkItemStatus {
    return new WorkItemStatus({ value: 'completed' });
  }

  static failed(): WorkItemStatus {
    return new WorkItemStatus({ value: 'failed' });
  }

  static blocked(): WorkItemStatus {
    return new WorkItemStatus({ value: 'blocked' });
  }

  static cancelled(): WorkItemStatus {
    return new WorkItemStatus({ value: 'cancelled' });
  }

  static create(value: string): Result<WorkItemStatus, InvalidEnumValueError> {
    if (!VALID_STATUSES.includes(value as WorkItemStatusType)) {
      return err(
        new InvalidEnumValueError('workItemStatus', value, [...VALID_STATUSES]),
      );
    }
    return ok(new WorkItemStatus({ value: value as WorkItemStatusType }));
  }

  override toString(): string {
    return this.props.value;
  }
}
