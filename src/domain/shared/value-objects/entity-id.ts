import { InvalidIdError } from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_ID_LENGTH = 128;

interface EntityIdProps {
  value: string;
}

export abstract class EntityId<
  T extends string = string,
> extends ValueObject<EntityIdProps> {
  protected constructor(props: EntityIdProps) {
    super(props);
  }

  get value(): T {
    return this.props.value as T;
  }

  protected static validate(
    value: string,
    fieldName: string,
  ): Result<string, InvalidIdError> {
    if (!value || value.trim().length === 0) {
      return err(new InvalidIdError(fieldName, value));
    }

    if (value.length > MAX_ID_LENGTH) {
      return err(new InvalidIdError(fieldName, value));
    }

    if (!UUID_V4_REGEX.test(value)) {
      return err(new InvalidIdError(fieldName, value));
    }

    return ok(value);
  }

  protected static generateUUID(): string {
    return crypto.randomUUID();
  }

  override toString(): string {
    return this.props.value;
  }

  protected override equalsCore(other: EntityId<T>): boolean {
    return this.props.value === other.props.value;
  }
}
