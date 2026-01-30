import { InvalidLengthError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const MIN_PRIORITY = 1;
const MAX_PRIORITY = 10;
const DEFAULT_PRIORITY = 5;

interface TaskPriorityProps {
  value: number;
}

export class TaskPriority extends ValueObject<TaskPriorityProps> {
  private constructor(props: TaskPriorityProps) {
    super(props);
  }

  get value(): number {
    return this.props.value;
  }

  get isHighPriority(): boolean {
    return this.props.value >= 8;
  }

  get isLowPriority(): boolean {
    return this.props.value <= 3;
  }

  static create(value: number): Result<TaskPriority, InvalidLengthError> {
    if (value < MIN_PRIORITY || value > MAX_PRIORITY) {
      return err(
        new InvalidLengthError('priority', value, MIN_PRIORITY, MAX_PRIORITY),
      );
    }

    return ok(new TaskPriority({ value }));
  }

  static default(): TaskPriority {
    return new TaskPriority({ value: DEFAULT_PRIORITY });
  }

  static high(): TaskPriority {
    return new TaskPriority({ value: MAX_PRIORITY });
  }

  static low(): TaskPriority {
    return new TaskPriority({ value: MIN_PRIORITY });
  }

  override toString(): string {
    return this.props.value.toString();
  }
}
