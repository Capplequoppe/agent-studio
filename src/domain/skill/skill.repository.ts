import type { Skill } from './skill.aggregate.js';
import type { SkillId } from './value-objects/skill-id.js';

export interface SkillRepository {
  findById(id: SkillId): Promise<Skill | null>;
  findByName(name: string): Promise<Skill | null>;
  save(skill: Skill): Promise<void>;
  delete(id: SkillId): Promise<void>;
  findAll(): Promise<Skill[]>;
}
