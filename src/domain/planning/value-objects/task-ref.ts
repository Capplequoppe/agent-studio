import type { ValidationError } from '../../shared/errors/domain-errors.js';
import { InvalidFormatError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

interface TaskRefProps {
  value: string;
}

export class TaskRef extends ValueObject<TaskRefProps> {
  private constructor(props: TaskRefProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(value: string): Result<TaskRef, ValidationError> {
    if (!value || value.trim().length === 0) {
      return err(new InvalidFormatError('taskRef', 'non-empty string', value));
    }

    return ok(new TaskRef({ value }));
  }

  static fromString(value: string): Result<TaskRef, ValidationError> {
    return TaskRef.create(value);
  }

  override toString(): string {
    return this.props.value;
  }
}
