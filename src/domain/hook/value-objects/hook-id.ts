import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class HookId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<HookId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'HookId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new HookId(value));
  }

  static generate(): HookId {
    return new HookId(EntityId.generateUUID());
  }
}
