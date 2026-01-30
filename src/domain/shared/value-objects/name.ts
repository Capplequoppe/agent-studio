import {
  InvalidFormatError,
  InvalidLengthError,
} from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

const NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_-]*$/;
const MIN_LENGTH = 1;
const MAX_LENGTH = 100;

interface NameProps {
  value: string;
}

export class Name extends ValueObject<NameProps> {
  private constructor(props: NameProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(
    value: string,
    fieldName = 'name',
  ): Result<Name, InvalidLengthError | InvalidFormatError> {
    const trimmed = value.trim();

    if (trimmed.length < MIN_LENGTH || trimmed.length > MAX_LENGTH) {
      return err(
        new InvalidLengthError(
          fieldName,
          trimmed.length,
          MIN_LENGTH,
          MAX_LENGTH,
        ),
      );
    }

    if (!NAME_REGEX.test(trimmed)) {
      return err(
        new InvalidFormatError(
          fieldName,
          'starts with letter, contains only alphanumeric, underscore, or hyphen',
          trimmed,
        ),
      );
    }

    return ok(new Name({ value: trimmed }));
  }

  override toString(): string {
    return this.props.value;
  }
}
