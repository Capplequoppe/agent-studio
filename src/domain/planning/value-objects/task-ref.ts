import type { ValidationError } from '../../shared/errors/domain-errors.js';
import { InvalidFormatError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
      return err(
        new InvalidFormatError('taskRef', 'non-empty UUID string', value),
      );
    }

    if (!UUID_V4_REGEX.test(value)) {
      return err(new InvalidFormatError('taskRef', 'UUID v4 format', value));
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
