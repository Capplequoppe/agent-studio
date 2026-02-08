import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import type { Result } from '../../domain/shared/result.js';

export interface LocalPlanStorage {
  save(plan: Plan, basePath: string): Promise<void>;
  load(basePath: string): Promise<Result<Plan, DomainError>>;
  exists(basePath: string): Promise<boolean>;
  delete(basePath: string): Promise<void>;
}
