import { isOk } from '../../../domain/shared/result.js';
import type { Skill } from '../../../domain/skill/skill.aggregate.js';
import type { SkillRepository } from '../../../domain/skill/skill.repository.js';
import type { SkillId } from '../../../domain/skill/value-objects/skill-id.js';
import { MappingError } from '../errors/persistence-errors.js';
import { BaseJsonRepository } from './base-json.repository.js';
import type { SkillDto } from './dtos/skill.dto.js';
import { dtoToSkill, skillToDto } from './mappers/skill.mapper.js';

export class SkillJsonRepository
  extends BaseJsonRepository<SkillDto>
  implements SkillRepository
{
  constructor(basePath: string) {
    super(basePath, 'skills.json');
  }

  async findById(id: SkillId): Promise<Skill | null> {
    const dto = await this.findEntityById(id.value);
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async findByName(name: string): Promise<Skill | null> {
    const dto = await this.findEntityByPredicate(
      (entity) => entity.name === name,
    );
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async save(skill: Skill): Promise<void> {
    const dto = skillToDto(skill);
    await this.saveEntity(dto);
  }

  async delete(id: SkillId): Promise<void> {
    await this.deleteEntity(id.value);
  }

  async findAll(): Promise<Skill[]> {
    const dtos = await this.getAllEntities();
    const skills: Skill[] = [];
    for (const dto of dtos) {
      skills.push(await this.toDomain(dto));
    }
    return skills;
  }

  private async toDomain(dto: SkillDto): Promise<Skill> {
    const result = dtoToSkill(dto);
    if (!isOk(result)) {
      throw new MappingError('Skill', result.error.message, result.error);
    }
    return result.value;
  }
}
