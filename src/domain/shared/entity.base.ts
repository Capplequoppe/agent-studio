import type { EntityId } from './value-objects/entity-id.js';

export abstract class Entity<TId extends EntityId<string>> {
  protected readonly _id: TId;

  protected constructor(id: TId) {
    this._id = id;
  }

  get id(): TId {
    return this._id;
  }

  public equals(other: Entity<TId> | null | undefined): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (!(other instanceof this.constructor)) {
      return false;
    }
    return this._id.equals(other._id);
  }
}
