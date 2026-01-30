import { isOk } from '../../../domain/shared/result.js';
import type { SubAgent } from '../../../domain/subagent/subagent.aggregate.js';
import type { SubAgentRepository } from '../../../domain/subagent/subagent.repository.js';
import type { SubAgentId } from '../../../domain/subagent/value-objects/subagent-id.js';
import { MappingError } from '../errors/persistence-errors.js';
import { BaseJsonRepository } from './base-json.repository.js';
import type { SubAgentDto } from './dtos/subagent.dto.js';
import { dtoToSubAgent, subAgentToDto } from './mappers/subagent.mapper.js';

export class SubAgentJsonRepository
  extends BaseJsonRepository<SubAgentDto>
  implements SubAgentRepository
{
  constructor(basePath: string) {
    super(basePath, 'subagents.json');
  }

  async findById(id: SubAgentId): Promise<SubAgent | null> {
    const dto = await this.findEntityById(id.value);
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async findByName(name: string): Promise<SubAgent | null> {
    const dto = await this.findEntityByPredicate(
      (entity) => entity.name === name,
    );
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async save(subagent: SubAgent): Promise<void> {
    const dto = subAgentToDto(subagent);
    await this.saveEntity(dto);
  }

  async delete(id: SubAgentId): Promise<void> {
    await this.deleteEntity(id.value);
  }

  async findAll(): Promise<SubAgent[]> {
    const dtos = await this.getAllEntities();
    const subagents: SubAgent[] = [];
    for (const dto of dtos) {
      subagents.push(await this.toDomain(dto));
    }
    return subagents;
  }

  private async toDomain(dto: SubAgentDto): Promise<SubAgent> {
    const result = dtoToSubAgent(dto);
    if (!isOk(result)) {
      throw new MappingError('SubAgent', result.error.message, result.error);
    }
    return result.value;
  }
}
