import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class PlanId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<PlanId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'PlanId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new PlanId(value));
  }

  static generate(): PlanId {
    return new PlanId(EntityId.generateUUID());
  }
}
