import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { DependencyGraph } from '../../domain/planning/value-objects/dependency-graph.vo.js';
import type { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import type { WorkItem } from '../../domain/planning/work-item.entity.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import type { Result } from '../../domain/shared/result.js';

export interface CreatePlanInput {
  id?: string;
  title: string;
  description: string;
}

export interface UpdatePlanInput {
  title?: string;
  description?: string;
}

export interface AddEpicInput {
  id?: string;
  title: string;
  description: string;
  order: number;
  parentEpicRef?: string;
}

export interface UpdateEpicInput {
  title?: string;
  description?: string;
  order?: number;
}

export interface AddWorkItemInput {
  id?: string;
  title: string;
  description: string;
  epicId: string;
  priority?: string;
  acceptanceCriteria?: string[];
  // Execution plan fields (legacy, but still supported for backward compatibility)
  files?: string[];
  testCases?: string;
  additionalNotes?: string;
  architectureNotes?: string;
}

export interface UpdateWorkItemInput {
  title?: string;
  description?: string;
  priority?: string;
  acceptanceCriteria?: string[];
  // Execution plan fields (legacy, but still supported for backward compatibility)
  files?: string[] | null;
  testCases?: string | null;
  additionalNotes?: string | null;
  architectureNotes?: string | null;
}

export interface PlanOrchestratorService {
  createPlan(input: CreatePlanInput): Promise<Result<Plan, DomainError>>;
  updatePlan(
    planId: PlanId,
    input: UpdatePlanInput,
  ): Promise<Result<Plan, DomainError>>;
  getPlan(planId: PlanId): Promise<Plan | null>;
  getAllPlans(): Promise<Plan[]>;
  deletePlan(planId: PlanId): Promise<void>;

  addEpic(
    planId: PlanId,
    input: AddEpicInput,
  ): Promise<Result<Plan, DomainError>>;
  updateEpic(
    planId: PlanId,
    epicId: EpicId,
    input: UpdateEpicInput,
  ): Promise<Result<Plan, DomainError>>;
  removeEpic(
    planId: PlanId,
    epicId: EpicId,
  ): Promise<Result<Plan, DomainError>>;

  addWorkItem(
    planId: PlanId,
    input: AddWorkItemInput,
  ): Promise<Result<Plan, DomainError>>;
  updateWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
    input: UpdateWorkItemInput,
  ): Promise<Result<Plan, DomainError>>;
  removeWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  startWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
    identityId: IdentityId,
  ): Promise<Result<Plan, DomainError>>;

  addDependency(
    planId: PlanId,
    from: WorkItemId,
    to: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  removeDependency(
    planId: PlanId,
    from: WorkItemId,
    to: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;

  activateEpic(
    planId: PlanId,
    epicId: EpicId,
  ): Promise<Result<Plan, DomainError>>;
  completeEpic(
    planId: PlanId,
    epicId: EpicId,
  ): Promise<Result<Plan, DomainError>>;
  cancelEpic(
    planId: PlanId,
    epicId: EpicId,
  ): Promise<Result<Plan, DomainError>>;

  markWorkItemReady(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  completeWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  failWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
    error?: string,
  ): Promise<Result<Plan, DomainError>>;
  cancelWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  blockWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;
  unblockWorkItem(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<Plan, DomainError>>;

  // ── Dependency queries ────────────────────────────────────────────
  getUnblockedWorkItems(
    planId: PlanId,
  ): Promise<Result<readonly WorkItem[], DomainError>>;
  getDependencyGraph(
    planId: PlanId,
  ): Promise<Result<DependencyGraph, DomainError>>;
  isWorkItemBlocked(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<boolean, DomainError>>;
  getTransitiveBlockers(
    planId: PlanId,
    workItemId: WorkItemId,
  ): Promise<Result<readonly WorkItem[], DomainError>>;
}
