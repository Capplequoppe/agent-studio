import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class WorkItemId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<WorkItemId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'WorkItemId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new WorkItemId(value));
  }

  static generate(): WorkItemId {
    return new WorkItemId(EntityId.generateUUID());
  }
}
