import { EntityId } from '../../shared/value-objects/entity-id.js';

export class SessionId extends EntityId {
  private constructor(value: string) {
    super({ value });
  }

  static generate(): SessionId {
    return new SessionId(crypto.randomUUID());
  }

  static fromString(id: string): SessionId {
    return new SessionId(id);
  }
}
