import { InvalidEnumValueError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export type WorkItemPriorityType = (typeof VALID_PRIORITIES)[number];

interface WorkItemPriorityProps {
  value: WorkItemPriorityType;
}

export class WorkItemPriority extends ValueObject<WorkItemPriorityProps> {
  private constructor(props: WorkItemPriorityProps) {
    super(props);
  }

  get value(): WorkItemPriorityType {
    return this.props.value;
  }

  get isLow(): boolean {
    return this.props.value === 'low';
  }

  get isMedium(): boolean {
    return this.props.value === 'medium';
  }

  get isHigh(): boolean {
    return this.props.value === 'high';
  }

  get isCritical(): boolean {
    return this.props.value === 'critical';
  }

  static low(): WorkItemPriority {
    return new WorkItemPriority({ value: 'low' });
  }

  static medium(): WorkItemPriority {
    return new WorkItemPriority({ value: 'medium' });
  }

  static high(): WorkItemPriority {
    return new WorkItemPriority({ value: 'high' });
  }

  static critical(): WorkItemPriority {
    return new WorkItemPriority({ value: 'critical' });
  }

  static default(): WorkItemPriority {
    return WorkItemPriority.medium();
  }

  static create(
    value: string,
  ): Result<WorkItemPriority, InvalidEnumValueError> {
    if (!VALID_PRIORITIES.includes(value as WorkItemPriorityType)) {
      return err(
        new InvalidEnumValueError('workItemPriority', value, [
          ...VALID_PRIORITIES,
        ]),
      );
    }
    return ok(new WorkItemPriority({ value: value as WorkItemPriorityType }));
  }

  override toString(): string {
    return this.props.value;
  }
}
