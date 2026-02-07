import { ValidationError } from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';
import type { WorkItemId } from './work-item-id.js';

interface DependencyProps {
  fromId: string;
  toId: string;
}

export class Dependency extends ValueObject<DependencyProps> {
  private constructor(props: DependencyProps) {
    super(props);
  }

  /** The work item that depends on another (is blocked by toId) */
  get fromId(): string {
    return this.props.fromId;
  }

  /** The work item that blocks the other (fromId is blocked by this) */
  get toId(): string {
    return this.props.toId;
  }

  static create(
    from: WorkItemId,
    to: WorkItemId,
  ): Result<Dependency, ValidationError> {
    if (from.value === to.value) {
      return err(
        new ValidationError(
          'dependency',
          'A work item cannot depend on itself',
        ),
      );
    }

    return ok(
      new Dependency({
        fromId: from.value,
        toId: to.value,
      }),
    );
  }

  static reconstitute(fromId: string, toId: string): Dependency {
    return new Dependency({ fromId, toId });
  }

  override toString(): string {
    return `${this.props.fromId} -> ${this.props.toId}`;
  }
}
