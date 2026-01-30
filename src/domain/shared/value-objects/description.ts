import { InvalidLengthError } from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

const MIN_LENGTH = 1;
const MAX_LENGTH = 1000;

interface DescriptionProps {
  value: string;
}

export class Description extends ValueObject<DescriptionProps> {
  private constructor(props: DescriptionProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(
    value: string,
    fieldName = 'description',
  ): Result<Description, InvalidLengthError> {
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

    return ok(new Description({ value: trimmed }));
  }

  override toString(): string {
    return this.props.value;
  }
}
