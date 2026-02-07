import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class EpicId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<EpicId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'EpicId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new EpicId(value));
  }

  static generate(): EpicId {
    return new EpicId(EntityId.generateUUID());
  }
}
