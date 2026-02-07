import type { Plan } from './plan.aggregate.js';
import type { PlanId } from './value-objects/plan-id.js';
import type { TaskRef } from './value-objects/task-ref.js';

export interface PlanRepository {
  findById(id: PlanId): Promise<Plan | null>;
  findAll(): Promise<Plan[]>;
  save(plan: Plan): Promise<void>;
  delete(id: PlanId): Promise<void>;
  findByWorkItemTaskRef(taskRef: TaskRef): Promise<Plan | null>;
}
