import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_MERGE_STRATEGIES = ['append', 'replace'] as const;

export type CallbackMergeStrategyValue =
  (typeof VALID_MERGE_STRATEGIES)[number];

interface CallbackMergeStrategyProps {
  value: CallbackMergeStrategyValue;
}

export class CallbackMergeStrategy extends ValueObject<CallbackMergeStrategyProps> {
  private constructor(props: CallbackMergeStrategyProps) {
    super(props);
  }

  get value(): CallbackMergeStrategyValue {
    return this.props.value;
  }

  get isAppend(): boolean {
    return this.props.value === 'append';
  }

  get isReplace(): boolean {
    return this.props.value === 'replace';
  }

  static append(): CallbackMergeStrategy {
    return new CallbackMergeStrategy({ value: 'append' });
  }

  static replace(): CallbackMergeStrategy {
    return new CallbackMergeStrategy({ value: 'replace' });
  }

  static default(): CallbackMergeStrategy {
    return CallbackMergeStrategy.append();
  }

  static create(
    value: string,
  ): Result<CallbackMergeStrategy, InvalidEnumValueError> {
    if (!VALID_MERGE_STRATEGIES.includes(value as CallbackMergeStrategyValue)) {
      return err(
        new InvalidEnumValueError('callbackMergeStrategy', value, [
          ...VALID_MERGE_STRATEGIES,
        ]),
      );
    }
    return ok(
      new CallbackMergeStrategy({ value: value as CallbackMergeStrategyValue }),
    );
  }

  override toString(): string {
    return this.props.value;
  }
}
