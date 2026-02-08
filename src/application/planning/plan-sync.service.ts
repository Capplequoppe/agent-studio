import type { Plan } from '../../domain/planning/plan.aggregate.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type { RemoteProviderType } from '../../domain/planning/value-objects/remote-ref.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import type { Result } from '../../domain/shared/result.js';

export interface SyncConflict {
  entityType: 'epic' | 'workItem';
  entityId: string;
  localVersion: unknown;
  remoteVersion: unknown;
}

export interface SyncResult {
  success: boolean;
  published: number;
  pulled: number;
  conflicts: SyncConflict[];
}

export interface PlanSyncService {
  publishToRemote(
    planId: PlanId,
    provider: RemoteProviderType,
    projectId: string,
  ): Promise<Result<SyncResult, DomainError>>;

  pullFromRemote(
    planId: PlanId,
    provider: RemoteProviderType,
    projectId: string,
  ): Promise<Result<SyncResult, DomainError>>;

  sync(
    planId: PlanId,
    provider: RemoteProviderType,
    projectId: string,
  ): Promise<Result<SyncResult, DomainError>>;

  resolveConflict(
    planId: PlanId,
    entityId: string,
    resolution: 'local' | 'remote',
  ): Promise<Result<Plan, DomainError>>;
}
