import type { Identity } from '../../../domain/identity/identity.aggregate.js';
import type { IdentityRepository } from '../../../domain/identity/identity.repository.js';
import type { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import { isOk } from '../../../domain/shared/result.js';
import { MappingError } from '../errors/persistence-errors.js';
import { BaseJsonRepository } from './base-json.repository.js';
import type { IdentityDto } from './dtos/identity.dto.js';
import { dtoToIdentity, identityToDto } from './mappers/identity.mapper.js';

export class IdentityJsonRepository
  extends BaseJsonRepository<IdentityDto>
  implements IdentityRepository
{
  constructor(basePath: string) {
    super(basePath, 'identities.json');
  }

  async findById(id: IdentityId): Promise<Identity | null> {
    const dto = await this.findEntityById(id.value);
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async findByName(name: string): Promise<Identity | null> {
    const dto = await this.findEntityByPredicate(
      (entity) => entity.name === name,
    );
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async save(identity: Identity): Promise<void> {
    const dto = identityToDto(identity);
    await this.saveEntity(dto);
  }

  async delete(id: IdentityId): Promise<void> {
    await this.deleteEntity(id.value);
  }

  async findAll(): Promise<Identity[]> {
    const dtos = await this.getAllEntities();
    const identities: Identity[] = [];
    for (const dto of dtos) {
      identities.push(await this.toDomain(dto));
    }
    return identities;
  }

  private async toDomain(dto: IdentityDto): Promise<Identity> {
    const result = dtoToIdentity(dto);
    if (!isOk(result)) {
      throw new MappingError('Identity', result.error.message, result.error);
    }
    return result.value;
  }
}
