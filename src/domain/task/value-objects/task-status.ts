import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_STATUSES = [
  'pending',
  'in_progress',
  'completed',
  'failed',
  'cancelled',
] as const;

export type TaskStatusType = (typeof VALID_STATUSES)[number];

interface TaskStatusProps {
  value: TaskStatusType;
}

export class TaskStatus extends ValueObject<TaskStatusProps> {
  private constructor(props: TaskStatusProps) {
    super(props);
  }

  get value(): TaskStatusType {
    return this.props.value;
  }

  get isPending(): boolean {
    return this.props.value === 'pending';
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

  get isCancelled(): boolean {
    return this.props.value === 'cancelled';
  }

  get isTerminal(): boolean {
    return this.isCompleted || this.isFailed || this.isCancelled;
  }

  get canStart(): boolean {
    return this.isPending;
  }

  get canCancel(): boolean {
    return this.isPending || this.isInProgress;
  }

  get canComplete(): boolean {
    return this.isInProgress;
  }

  get canFail(): boolean {
    return this.isInProgress;
  }

  static pending(): TaskStatus {
    return new TaskStatus({ value: 'pending' });
  }

  static inProgress(): TaskStatus {
    return new TaskStatus({ value: 'in_progress' });
  }

  static completed(): TaskStatus {
    return new TaskStatus({ value: 'completed' });
  }

  static failed(): TaskStatus {
    return new TaskStatus({ value: 'failed' });
  }

  static cancelled(): TaskStatus {
    return new TaskStatus({ value: 'cancelled' });
  }

  static create(value: string): Result<TaskStatus, InvalidEnumValueError> {
    if (!VALID_STATUSES.includes(value as TaskStatusType)) {
      return err(
        new InvalidEnumValueError('status', value, [...VALID_STATUSES]),
      );
    }
    return ok(new TaskStatus({ value: value as TaskStatusType }));
  }

  override toString(): string {
    return this.props.value;
  }
}
