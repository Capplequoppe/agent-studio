import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class TaskId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<TaskId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'TaskId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new TaskId(value));
  }

  static generate(): TaskId {
    return new TaskId(EntityId.generateUUID());
  }
}
