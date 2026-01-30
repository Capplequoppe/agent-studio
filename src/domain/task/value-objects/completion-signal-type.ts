import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_SIGNAL_TYPES = ['stream_end', 'result_message', 'error'] as const;

export type CompletionSignalTypeValue = (typeof VALID_SIGNAL_TYPES)[number];

interface CompletionSignalTypeProps {
  value: CompletionSignalTypeValue;
}

/**
 * Value object representing the type of signal that triggered task completion.
 */
export class CompletionSignalType extends ValueObject<CompletionSignalTypeProps> {
  private constructor(props: CompletionSignalTypeProps) {
    super(props);
  }

  get value(): CompletionSignalTypeValue {
    return this.props.value;
  }

  get isStreamEnd(): boolean {
    return this.props.value === 'stream_end';
  }

  get isResultMessage(): boolean {
    return this.props.value === 'result_message';
  }

  get isError(): boolean {
    return this.props.value === 'error';
  }

  /**
   * Indicates whether this signal type represents a successful completion.
   */
  get isSuccess(): boolean {
    return this.isStreamEnd || this.isResultMessage;
  }

  /**
   * Indicates whether this signal type represents a failure.
   */
  get isFailure(): boolean {
    return this.isError;
  }

  static streamEnd(): CompletionSignalType {
    return new CompletionSignalType({ value: 'stream_end' });
  }

  static resultMessage(): CompletionSignalType {
    return new CompletionSignalType({ value: 'result_message' });
  }

  static error(): CompletionSignalType {
    return new CompletionSignalType({ value: 'error' });
  }

  static create(
    value: string,
  ): Result<CompletionSignalType, InvalidEnumValueError> {
    if (!VALID_SIGNAL_TYPES.includes(value as CompletionSignalTypeValue)) {
      return err(
        new InvalidEnumValueError('completionSignalType', value, [
          ...VALID_SIGNAL_TYPES,
        ]),
      );
    }
    return ok(
      new CompletionSignalType({ value: value as CompletionSignalTypeValue }),
    );
  }

  override toString(): string {
    return this.props.value;
  }
}
