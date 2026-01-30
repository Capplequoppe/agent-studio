export { Identity, type IdentityProps } from './identity.aggregate.js';
export {
  type CreateIdentityInput,
  createIdentity,
  reconstituteIdentity,
} from './identity.factory.js';
export { IdentityDomainModule } from './identity.module.js';
export type { IdentityRepository } from './identity.repository.js';
export * from './value-objects/index.js';
