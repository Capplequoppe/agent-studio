import type { SubAgent } from './subagent.aggregate.js';
import type { SubAgentId } from './value-objects/subagent-id.js';

export interface SubAgentRepository {
  findById(id: SubAgentId): Promise<SubAgent | null>;
  findByName(name: string): Promise<SubAgent | null>;
  save(subagent: SubAgent): Promise<void>;
  delete(id: SubAgentId): Promise<void>;
  findAll(): Promise<SubAgent[]>;
}
