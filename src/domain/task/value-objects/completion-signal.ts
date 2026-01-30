import { ValueObject } from '../../shared/value-object.base.js';
import type {
  CompletionSignalType,
  CompletionSignalTypeValue,
} from './completion-signal-type.js';

interface CompletionSignalProps {
  type: CompletionSignalType;
  content: string;
  detectedAt: Date;
  strategyName: string;
}

/**
 * Value object encapsulating completion detection data.
 * Contains the signal type, extracted content, detection timestamp,
 * and the name of the strategy that detected the completion.
 */
export class CompletionSignal extends ValueObject<CompletionSignalProps> {
  private constructor(props: CompletionSignalProps) {
    super(props);
  }

  get type(): CompletionSignalType {
    return this.props.type;
  }

  get typeValue(): CompletionSignalTypeValue {
    return this.props.type.value;
  }

  get content(): string {
    return this.props.content;
  }

  get detectedAt(): Date {
    return new Date(this.props.detectedAt.getTime());
  }

  get strategyName(): string {
    return this.props.strategyName;
  }

  /**
   * Indicates whether this signal represents a successful completion.
   */
  get isSuccess(): boolean {
    return this.props.type.isSuccess;
  }

  /**
   * Indicates whether this signal represents a failure.
   */
  get isFailure(): boolean {
    return this.props.type.isFailure;
  }

  static create(
    type: CompletionSignalType,
    content: string,
    strategyName: string,
    detectedAt?: Date,
  ): CompletionSignal {
    return new CompletionSignal({
      type,
      content,
      detectedAt: detectedAt ?? new Date(),
      strategyName,
    });
  }

  override toString(): string {
    return `CompletionSignal(${this.props.type.value}, strategy=${this.props.strategyName})`;
  }
}
