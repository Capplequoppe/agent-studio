import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_CALLBACK_TYPES = ['webhook', 'report_to'] as const;

export type CallbackTypeValue = (typeof VALID_CALLBACK_TYPES)[number];

interface CallbackTypeProps {
  value: CallbackTypeValue;
}

export class CallbackType extends ValueObject<CallbackTypeProps> {
  private constructor(props: CallbackTypeProps) {
    super(props);
  }

  get value(): CallbackTypeValue {
    return this.props.value;
  }

  get isWebhook(): boolean {
    return this.props.value === 'webhook';
  }

  get isReportTo(): boolean {
    return this.props.value === 'report_to';
  }

  static webhook(): CallbackType {
    return new CallbackType({ value: 'webhook' });
  }

  static reportTo(): CallbackType {
    return new CallbackType({ value: 'report_to' });
  }

  static create(value: string): Result<CallbackType, InvalidEnumValueError> {
    if (!VALID_CALLBACK_TYPES.includes(value as CallbackTypeValue)) {
      return err(
        new InvalidEnumValueError('callbackType', value, [
          ...VALID_CALLBACK_TYPES,
        ]),
      );
    }
    return ok(new CallbackType({ value: value as CallbackTypeValue }));
  }

  override toString(): string {
    return this.props.value;
  }
}
