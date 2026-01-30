import type { InvalidIdError } from '../../shared/errors/domain-errors.js';
import { ok, type Result } from '../../shared/result.js';
import { EntityId } from '../../shared/value-objects/entity-id.js';

export class SkillId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<SkillId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'SkillId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return ok(new SkillId(value));
  }

  static generate(): SkillId {
    return new SkillId(EntityId.generateUUID());
  }
}
