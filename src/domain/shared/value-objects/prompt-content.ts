import { InvalidLengthError } from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

const MIN_LENGTH = 1;
const MAX_LENGTH = 100_000;

interface PromptContentProps {
  value: string;
}

export class PromptContent extends ValueObject<PromptContentProps> {
  private constructor(props: PromptContentProps) {
    super(props);
  }

  get value(): string {
    return this.props.value;
  }

  static create(
    value: string,
    fieldName = 'content',
  ): Result<PromptContent, InvalidLengthError> {
    if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) {
      return err(
        new InvalidLengthError(fieldName, value.length, MIN_LENGTH, MAX_LENGTH),
      );
    }

    return ok(new PromptContent({ value }));
  }

  override toString(): string {
    return this.props.value;
  }
}
