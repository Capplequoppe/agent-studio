import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Plan, type PlanProps } from './plan.aggregate.js';
import { PlanId } from './value-objects/plan-id.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';

export interface CreatePlanInput {
  id?: string;
  title: string;
  description: string;
}

export function createPlan(
  input: CreatePlanInput,
): Result<Plan, DomainError> {
  const idResult = input.id ? PlanId.create(input.id) : ok(PlanId.generate());
  if (!idResult.ok) return idResult;

  const titleResult = PlanTitle.create(input.title);
  if (!titleResult.ok) return titleResult;

  const now = new Date();

  const props: PlanProps = {
    id: idResult.value,
    title: titleResult.value,
    description: input.description,
    epics: [],
    workItems: [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: now,
    updatedAt: now,
    version: 0,
  };

  return ok(Plan.create(props));
}

export function reconstitutePlan(props: PlanProps): Result<Plan, DomainError> {
  return ok(Plan.create(props));
}
