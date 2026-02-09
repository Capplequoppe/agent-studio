import type { Epic } from '../../domain/planning/epic.entity.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type {
  RemoteProviderType,
  RemoteRef,
} from '../../domain/planning/value-objects/remote-ref.js';
import type { WorkItemStatusType } from '../../domain/planning/value-objects/work-item-status.js';
import type { WorkItem } from '../../domain/planning/work-item.entity.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import type { Result } from '../../domain/shared/result.js';

export interface EpicRemoteData {
  title: string;
  description: string;
  status: string;
  remoteRef: RemoteRef;
}

export interface WorkItemRemoteData {
  title: string;
  description: string;
  status: string;
  priority: string;
  acceptanceCriteria: string[];
  remoteRef: RemoteRef;
}

export interface RemotePlanProvider {
  readonly providerType: RemoteProviderType;

  publishPlan(
    plan: Plan,
    projectId: string,
  ): Promise<Result<Plan, DomainError>>;
  pullPlan(
    planId: PlanId,
    projectId: string,
    remoteRef: RemoteRef,
  ): Promise<Result<Plan, DomainError>>;

  publishEpic(
    epic: Epic,
    projectId: string,
  ): Promise<Result<RemoteRef, DomainError>>;
  pullEpic(remoteRef: RemoteRef): Promise<Result<EpicRemoteData, DomainError>>;

  publishWorkItem(
    workItem: WorkItem,
    projectId: string,
    epicRemoteRef?: RemoteRef,
  ): Promise<Result<RemoteRef, DomainError>>;
  pullWorkItem(
    remoteRef: RemoteRef,
  ): Promise<Result<WorkItemRemoteData, DomainError>>;

  updateWorkItemStatus(
    remoteRef: RemoteRef,
    status: WorkItemStatusType,
  ): Promise<Result<void, DomainError>>;

  /**
   * Updates labels on a remote work item (issue).
   * Used to sync blocked status and other metadata that doesn't fit in standard fields.
   *
   * @param remoteRef - Reference to the remote work item
   * @param labelsToAdd - Labels to add (e.g., ['blocked'])
   * @param labelsToRemove - Labels to remove (e.g., ['blocked'])
   * @returns Result indicating success or failure
   */
  updateWorkItemLabels(
    remoteRef: RemoteRef,
    labelsToAdd: string[],
    labelsToRemove: string[],
  ): Promise<Result<void, DomainError>>;
}
