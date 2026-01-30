import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class SubAgentId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<SubAgentId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'SubAgentId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new SubAgentId(value));
  }

  static generate(): SubAgentId {
    return new SubAgentId(EntityId.generateUUID());
  }
}
