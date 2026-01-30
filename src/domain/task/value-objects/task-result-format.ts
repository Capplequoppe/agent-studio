import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_FORMATS = ['json', 'text'] as const;

export type TaskResultFormatType = (typeof VALID_FORMATS)[number];

interface TaskResultFormatProps {
  value: TaskResultFormatType;
}

export class TaskResultFormat extends ValueObject<TaskResultFormatProps> {
  private constructor(props: TaskResultFormatProps) {
    super(props);
  }

  get value(): TaskResultFormatType {
    return this.props.value;
  }

  get isJson(): boolean {
    return this.props.value === 'json';
  }

  get isText(): boolean {
    return this.props.value === 'text';
  }

  static json(): TaskResultFormat {
    return new TaskResultFormat({ value: 'json' });
  }

  static text(): TaskResultFormat {
    return new TaskResultFormat({ value: 'text' });
  }

  static default(): TaskResultFormat {
    return TaskResultFormat.text();
  }

  static create(
    value: string,
  ): Result<TaskResultFormat, InvalidEnumValueError> {
    if (!VALID_FORMATS.includes(value as TaskResultFormatType)) {
      return err(
        new InvalidEnumValueError('resultFormat', value, [...VALID_FORMATS]),
      );
    }
    return ok(new TaskResultFormat({ value: value as TaskResultFormatType }));
  }

  override toString(): string {
    return this.props.value;
  }
}
