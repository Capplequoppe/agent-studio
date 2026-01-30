export type ValidationErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_ID'
  | 'REQUIRED_FIELD'
  | 'INVALID_LENGTH'
  | 'INVALID_FORMAT'
  | 'INVALID_ENUM_VALUE'
  | 'DUPLICATE_ENTRY';

export type BusinessRuleErrorCode =
  | 'BUSINESS_RULE_VIOLATION'
  | 'CONFLICTING_CONFIGURATION';

export type DomainErrorCode =
  | ValidationErrorCode
  | BusinessRuleErrorCode
  | 'AGGREGATE_NOT_FOUND';

export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;

  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends DomainError {
  readonly code: ValidationErrorCode = 'VALIDATION_ERROR';
  readonly field: string;

  constructor(field: string, message: string) {
    super(`${field}: ${message}`);
    this.field = field;
  }
}

export class InvalidIdError extends ValidationError {
  override readonly code: ValidationErrorCode = 'INVALID_ID';

  constructor(field: string, value: string) {
    super(field, `Invalid ID format: "${value}"`);
  }
}

export class RequiredFieldError extends ValidationError {
  override readonly code: ValidationErrorCode = 'REQUIRED_FIELD';

  constructor(field: string) {
    super(field, 'This field is required');
  }
}

export class InvalidLengthError extends ValidationError {
  override readonly code: ValidationErrorCode = 'INVALID_LENGTH';
  readonly minLength: number | undefined;
  readonly maxLength: number | undefined;
  readonly actualLength: number;

  constructor(
    field: string,
    actualLength: number,
    minLength?: number,
    maxLength?: number,
  ) {
    const constraints: string[] = [];
    if (minLength !== undefined) {
      constraints.push(`min: ${minLength}`);
    }
    if (maxLength !== undefined) {
      constraints.push(`max: ${maxLength}`);
    }
    super(
      field,
      `Invalid length ${actualLength}. ${constraints.length > 0 ? `Constraints: ${constraints.join(', ')}` : ''}`,
    );
    this.minLength = minLength;
    this.maxLength = maxLength;
    this.actualLength = actualLength;
  }
}

export class InvalidFormatError extends ValidationError {
  override readonly code: ValidationErrorCode = 'INVALID_FORMAT';
  readonly expectedFormat: string;

  constructor(field: string, expectedFormat: string, actualValue: string) {
    super(
      field,
      `Invalid format. Expected ${expectedFormat}, got "${actualValue}"`,
    );
    this.expectedFormat = expectedFormat;
  }
}

export class InvalidEnumValueError extends ValidationError {
  override readonly code: ValidationErrorCode = 'INVALID_ENUM_VALUE';
  readonly allowedValues: readonly string[];

  constructor(field: string, value: string, allowedValues: readonly string[]) {
    super(
      field,
      `Invalid value "${value}". Allowed values: ${allowedValues.join(', ')}`,
    );
    this.allowedValues = allowedValues;
  }
}

export class DuplicateEntryError extends ValidationError {
  override readonly code: ValidationErrorCode = 'DUPLICATE_ENTRY';

  constructor(field: string, value: string) {
    super(field, `Duplicate entry: "${value}"`);
  }
}

export class BusinessRuleError extends DomainError {
  readonly code: BusinessRuleErrorCode = 'BUSINESS_RULE_VIOLATION';
  readonly ruleName: string;

  constructor(ruleName: string, message: string) {
    super(message);
    this.ruleName = ruleName;
  }
}

export class ConflictingConfigurationError extends BusinessRuleError {
  override readonly code: BusinessRuleErrorCode = 'CONFLICTING_CONFIGURATION';

  constructor(message: string) {
    super('conflicting_configuration', message);
  }
}

export class AggregateNotFoundError extends DomainError {
  readonly code: DomainErrorCode = 'AGGREGATE_NOT_FOUND';
  readonly aggregateType: string;
  readonly aggregateId: string;

  constructor(aggregateType: string, aggregateId: string) {
    super(`${aggregateType} with ID "${aggregateId}" not found`);
    this.aggregateType = aggregateType;
    this.aggregateId = aggregateId;
  }
}
