import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class IdentityId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<IdentityId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'IdentityId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new IdentityId(value));
  }

  static generate(): IdentityId {
    return new IdentityId(EntityId.generateUUID());
  }
}
