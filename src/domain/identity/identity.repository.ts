import type { Identity } from './identity.aggregate.js';
import type { IdentityId } from './value-objects/identity-id.js';

export interface IdentityRepository {
  findById(id: IdentityId): Promise<Identity | null>;
  findByName(name: string): Promise<Identity | null>;
  save(identity: Identity): Promise<void>;
  delete(id: IdentityId): Promise<void>;
  findAll(): Promise<Identity[]>;
}
