import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class CallbackId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<CallbackId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'CallbackId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new CallbackId(value));
  }

  static generate(): CallbackId {
    return new CallbackId(EntityId.generateUUID());
  }
}
