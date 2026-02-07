import { InvalidLengthError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const MIN_LENGTH = 1;
const MAX_LENGTH = 200;

interface PlanTitleProps {
  value: string;
}

export class PlanTitle extends ValueObject<PlanTitleProps> {
  private constructor(props: PlanTitleProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(
    value: string,
    fieldName = 'planTitle',
  ): Result<PlanTitle, InvalidLengthError> {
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

    return ok(new PlanTitle({ value: trimmed }));
  }

  override toString(): string {
    return this.props.value;
  }
}
