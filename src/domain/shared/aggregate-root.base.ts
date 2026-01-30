import { Entity } from './entity.base.js';
import type { EntityId } from './value-objects/entity-id.js';

export abstract class AggregateRoot<
  TId extends EntityId<string>,
> extends Entity<TId> {
  private readonly _version: number;

  protected constructor(id: TId, version = 0) {
    super(id);
    this._version = version;
  }

  get version(): number {
    return this._version;
  }
}
