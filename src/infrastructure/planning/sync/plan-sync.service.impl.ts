import { Inject, Injectable, Logger } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { EventEmitter2 } from '@nestjs/event-emitter';
import type {
  PlanSyncService,
  SyncConflict,
  SyncResult,
} from '../../../application/planning/plan-sync.service.js';
import type {
  EpicRemoteData,
  WorkItemRemoteData,
} from '../../../application/planning/remote-plan-provider.js';
import { PlanSyncedEvent } from '../../../domain/planning/events/plan-synced.event.js';
import type { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../../domain/planning/plan.repository.js';
import type { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import type { RemoteProviderType } from '../../../domain/planning/value-objects/remote-ref.js';
import {
  AggregateNotFoundError,
  BusinessRuleError,
  type DomainError,
} from '../../../domain/shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../../domain/shared/result.js';
import { PLAN_REPOSITORY } from '../../persistence/persistence.constants.js';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { DependencyMetricsService } from '../observability/metrics.service.js';
import { REMOTE_PROVIDER_REGISTRY } from '../planning.constants.js';
import type { RemoteProviderRegistry } from '../remote/remote-provider-registry.js';

@Injectable()
export class PlanSyncServiceImpl implements PlanSyncService {
  private readonly logger = new Logger(PlanSyncServiceImpl.name);

  constructor(
    @Inject(PLAN_REPOSITORY)
    private readonly planRepository: PlanRepository,
    @Inject(REMOTE_PROVIDER_REGISTRY)
    private readonly providerRegistry: RemoteProviderRegistry,
    private readonly eventEmitter: EventEmitter2,
    private readonly metricsService: DependencyMetricsService,
  ) {}

  // ── Publish ───────────────────────────────────────────────────────

  async publishToRemote(
    planId: PlanId,
    providerType: RemoteProviderType,
    projectId: string,
  ): Promise<Result<SyncResult, DomainError>> {
    const startTime = Date.now();

    const loadedPlan = await this.planRepository.findById(planId);
    if (!loadedPlan) {
      this.metricsService.recordRemoteSyncError(providerType, 'publish');
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const provider = this.providerRegistry.getProvider(providerType);
    if (!provider) {
      this.metricsService.recordRemoteSyncError(providerType, 'publish');
      return err(
        new BusinessRuleError(
          'ProviderNotFound',
          `Remote provider '${providerType}' is not registered`,
        ),
      );
    }

    let plan: Plan = loadedPlan;
    let published = 0;

    // Publish epics first to obtain remote refs for work item linking
    for (const epic of plan.epics) {
      if (!epic.syncMetadata.hasLocalChanges) {
        continue;
      }

      try {
        const publishResult = await provider.publishEpic(epic, projectId);
        if (!publishResult.ok) {
          this.logger.warn(
            `Failed to publish epic ${epic.id.value}: ${publishResult.error.message}`,
          );
          continue;
        }

        const updateResult: Result<Plan, DomainError> = plan.updateEpic(
          epic.id,
          (e) =>
            ok(
              e
                .linkRemote(publishResult.value)
                .updateSyncMetadata(e.syncMetadata.markSynced()),
            ),
        );

        if (!updateResult.ok) {
          this.logger.warn(
            `Failed to update epic ${epic.id.value} after publish: ${updateResult.error.message}`,
          );
          continue;
        }

        plan = updateResult.value;
        await this.planRepository.save(plan);
        published++;
      } catch (error) {
        this.logger.warn(
          `Unexpected error publishing epic ${epic.id.value}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // Publish work items
    for (const workItem of plan.workItems) {
      if (!workItem.syncMetadata.hasLocalChanges) {
        continue;
      }

      try {
        // Find the epic remote ref for linking
        const epic = plan.getEpic(workItem.epicRef);
        const epicRemoteRef = epic?.remoteRef;

        const publishResult = await provider.publishWorkItem(
          workItem,
          projectId,
          epicRemoteRef,
        );
        if (!publishResult.ok) {
          this.logger.warn(
            `Failed to publish work item ${workItem.id.value}: ${publishResult.error.message}`,
          );
          continue;
        }

        const updateResult: Result<Plan, DomainError> = plan.updateWorkItem(
          workItem.id,
          (w) =>
            ok(
              w
                .linkRemote(publishResult.value)
                .updateSyncMetadata(w.syncMetadata.markSynced()),
            ),
        );

        if (!updateResult.ok) {
          this.logger.warn(
            `Failed to update work item ${workItem.id.value} after publish: ${updateResult.error.message}`,
          );
          continue;
        }

        plan = updateResult.value;
        await this.planRepository.save(plan);
        published++;
      } catch (error) {
        this.logger.warn(
          `Unexpected error publishing work item ${workItem.id.value}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // Sync blocked labels after work items are published
    for (const workItem of plan.workItems) {
      if (!workItem.remoteRef) {
        continue; // Skip items not synced to remote
      }

      try {
        const isBlocked = plan.isWorkItemBlocked(workItem.id);
        const labelsToAdd: string[] = [];
        const labelsToRemove: string[] = [];

        if (isBlocked) {
          labelsToAdd.push('blocked');
        } else {
          labelsToRemove.push('blocked');
        }

        const labelResult = await provider.updateWorkItemLabels(
          workItem.remoteRef,
          labelsToAdd,
          labelsToRemove,
        );

        if (!labelResult.ok) {
          this.logger.warn(
            `Failed to update blocked label for work item ${workItem.id.value}: ${labelResult.error.message}`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Unexpected error updating blocked label for work item ${workItem.id.value}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (published > 0) {
      this.eventEmitter.emit(
        PlanSyncedEvent.eventName,
        new PlanSyncedEvent(planId, providerType),
      );
    }

    const durationMs = Date.now() - startTime;
    this.metricsService.recordRemoteSync(providerType, 'publish', durationMs);

    return ok({
      success: true,
      published,
      pulled: 0,
      conflicts: [],
    });
  }

  // ── Pull ──────────────────────────────────────────────────────────

  async pullFromRemote(
    planId: PlanId,
    providerType: RemoteProviderType,
    _projectId: string,
  ): Promise<Result<SyncResult, DomainError>> {
    const startTime = Date.now();

    const loadedPlan = await this.planRepository.findById(planId);
    if (!loadedPlan) {
      this.metricsService.recordRemoteSyncError(providerType, 'pull');
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const provider = this.providerRegistry.getProvider(providerType);
    if (!provider) {
      this.metricsService.recordRemoteSyncError(providerType, 'pull');
      return err(
        new BusinessRuleError(
          'ProviderNotFound',
          `Remote provider '${providerType}' is not registered`,
        ),
      );
    }

    let plan: Plan = loadedPlan;
    let pulled = 0;
    const conflicts: SyncConflict[] = [];

    // Pull epics
    for (const epic of plan.epics) {
      if (!epic.remoteRef) {
        continue;
      }

      try {
        const pullResult = await provider.pullEpic(epic.remoteRef);
        if (!pullResult.ok) {
          this.logger.warn(
            `Failed to pull epic ${epic.id.value}: ${pullResult.error.message}`,
          );
          continue;
        }

        const remoteData = pullResult.value;

        // Check for conflict: remote modified metadata
        const updatedSyncMetadata = epic.syncMetadata.markRemotelyModified();

        if (updatedSyncMetadata.hasConflict) {
          conflicts.push({
            entityType: 'epic',
            entityId: epic.id.value,
            localVersion: {
              title: epic.title.value,
              description: epic.description,
              status: epic.status.value,
            },
            remoteVersion: {
              title: remoteData.title,
              description: remoteData.description,
              status: remoteData.status,
            },
          });
          // Store the conflict metadata so resolution can detect it
          const conflictResult: Result<Plan, DomainError> = plan.updateEpic(
            epic.id,
            (e) => ok(e.updateSyncMetadata(updatedSyncMetadata)),
          );
          if (conflictResult.ok) {
            plan = conflictResult.value;
            await this.planRepository.save(plan);
          }
          continue;
        }

        // No conflict: apply remote changes
        const applyResult = this.applyEpicRemoteData(
          plan,
          epic.id.value,
          remoteData,
        );
        if (!applyResult.ok) {
          this.logger.warn(
            `Failed to apply remote data for epic ${epic.id.value}: ${applyResult.error.message}`,
          );
          continue;
        }

        plan = applyResult.value;
        await this.planRepository.save(plan);
        pulled++;
      } catch (error) {
        this.logger.warn(
          `Unexpected error pulling epic ${epic.id.value}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // Pull work items
    for (const workItem of plan.workItems) {
      if (!workItem.remoteRef) {
        continue;
      }

      try {
        const pullResult = await provider.pullWorkItem(workItem.remoteRef);
        if (!pullResult.ok) {
          this.logger.warn(
            `Failed to pull work item ${workItem.id.value}: ${pullResult.error.message}`,
          );
          continue;
        }

        const remoteData = pullResult.value;

        // Check for conflict
        const updatedSyncMetadata =
          workItem.syncMetadata.markRemotelyModified();

        if (updatedSyncMetadata.hasConflict) {
          conflicts.push({
            entityType: 'workItem',
            entityId: workItem.id.value,
            localVersion: {
              title: workItem.title.value,
              description: workItem.description,
              status: workItem.status.value,
              priority: workItem.priority.value,
            },
            remoteVersion: {
              title: remoteData.title,
              description: remoteData.description,
              status: remoteData.status,
              priority: remoteData.priority,
            },
          });
          // Store the conflict metadata
          const conflictResult: Result<Plan, DomainError> = plan.updateWorkItem(
            workItem.id,
            (w) => ok(w.updateSyncMetadata(updatedSyncMetadata)),
          );
          if (conflictResult.ok) {
            plan = conflictResult.value;
            await this.planRepository.save(plan);
          }
          continue;
        }

        // No conflict: apply remote changes
        const applyResult = this.applyWorkItemRemoteData(
          plan,
          workItem.id.value,
          remoteData,
        );
        if (!applyResult.ok) {
          this.logger.warn(
            `Failed to apply remote data for work item ${workItem.id.value}: ${applyResult.error.message}`,
          );
          continue;
        }

        plan = applyResult.value;
        await this.planRepository.save(plan);
        pulled++;
      } catch (error) {
        this.logger.warn(
          `Unexpected error pulling work item ${workItem.id.value}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    const durationMs = Date.now() - startTime;
    this.metricsService.recordRemoteSync(providerType, 'pull', durationMs);

    return ok({
      success: true,
      published: 0,
      pulled,
      conflicts,
    });
  }

  // ── Sync (bidirectional) ──────────────────────────────────────────

  async sync(
    planId: PlanId,
    providerType: RemoteProviderType,
    projectId: string,
  ): Promise<Result<SyncResult, DomainError>> {
    const startTime = Date.now();

    const publishResult = await this.publishToRemote(
      planId,
      providerType,
      projectId,
    );
    if (!publishResult.ok) {
      this.metricsService.recordRemoteSyncError(providerType, 'sync');
      return publishResult;
    }

    const pullResult = await this.pullFromRemote(
      planId,
      providerType,
      projectId,
    );
    if (!pullResult.ok) {
      this.metricsService.recordRemoteSyncError(providerType, 'sync');
      return pullResult;
    }

    const durationMs = Date.now() - startTime;
    this.metricsService.recordRemoteSync(providerType, 'sync', durationMs);

    return ok({
      success: true,
      published: publishResult.value.published,
      pulled: pullResult.value.pulled,
      conflicts: pullResult.value.conflicts,
    });
  }

  // ── Conflict Resolution ───────────────────────────────────────────

  async resolveConflict(
    planId: PlanId,
    entityId: string,
    resolution: 'local' | 'remote',
  ): Promise<Result<Plan, DomainError>> {
    const loadedPlan = await this.planRepository.findById(planId);
    if (!loadedPlan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    let plan: Plan = loadedPlan;

    // Find the entity -- could be an epic or work item
    const epic = plan.epics.find((e) => e.id.value === entityId);
    const workItem = plan.workItems.find((w) => w.id.value === entityId);

    if (!epic && !workItem) {
      return err(
        new BusinessRuleError(
          'EntityNotFound',
          `Entity '${entityId}' not found in plan '${planId.value}'`,
        ),
      );
    }

    // Verify the entity actually has a conflict
    const entity = epic ?? workItem;
    if (!entity?.syncMetadata.hasConflict) {
      return err(
        new BusinessRuleError(
          'NoConflict',
          `Entity '${entityId}' does not have a conflict to resolve`,
        ),
      );
    }

    if (resolution === 'local') {
      // Keep local state, just mark as synced to clear conflict
      if (epic) {
        const updateResult = plan.updateEpic(epic.id, (e) =>
          ok(e.updateSyncMetadata(e.syncMetadata.markSynced())),
        );
        if (!updateResult.ok) {
          return updateResult;
        }
        plan = updateResult.value;
      } else if (workItem) {
        const updateResult = plan.updateWorkItem(workItem.id, (w) =>
          ok(w.updateSyncMetadata(w.syncMetadata.markSynced())),
        );
        if (!updateResult.ok) {
          return updateResult;
        }
        plan = updateResult.value;
      }
    } else {
      // resolution === 'remote'
      // Need to get the provider to fetch latest remote state
      if (epic?.remoteRef) {
        const providerType = epic.remoteRef.provider;
        const provider = this.providerRegistry.getProvider(providerType);
        if (!provider) {
          return err(
            new BusinessRuleError(
              'ProviderNotFound',
              `Remote provider '${providerType}' is not registered`,
            ),
          );
        }

        const pullResult = await provider.pullEpic(epic.remoteRef);
        if (!pullResult.ok) {
          return err(pullResult.error);
        }

        const applyResult = this.applyEpicRemoteData(
          plan,
          epic.id.value,
          pullResult.value,
        );
        if (!applyResult.ok) {
          return applyResult;
        }
        plan = applyResult.value;
      } else if (workItem?.remoteRef) {
        const providerType = workItem.remoteRef.provider;
        const provider = this.providerRegistry.getProvider(providerType);
        if (!provider) {
          return err(
            new BusinessRuleError(
              'ProviderNotFound',
              `Remote provider '${providerType}' is not registered`,
            ),
          );
        }

        const pullResult = await provider.pullWorkItem(workItem.remoteRef);
        if (!pullResult.ok) {
          return err(pullResult.error);
        }

        const applyResult = this.applyWorkItemRemoteData(
          plan,
          workItem.id.value,
          pullResult.value,
        );
        if (!applyResult.ok) {
          return applyResult;
        }
        plan = applyResult.value;
      }
    }

    await this.planRepository.save(plan);
    return ok(plan);
  }

  // ── Private helpers ───────────────────────────────────────────────

  private applyEpicRemoteData(
    plan: Plan,
    epicIdValue: string,
    remoteData: EpicRemoteData,
  ): Result<Plan, DomainError> {
    const epic = plan.epics.find((e) => e.id.value === epicIdValue);
    if (!epic) {
      return err(
        new BusinessRuleError(
          'EpicNotFound',
          `Epic '${epicIdValue}' not found in plan`,
        ),
      );
    }

    return plan.updateEpic(epic.id, (e) =>
      ok(
        e
          .linkRemote(remoteData.remoteRef)
          .updateSyncMetadata(e.syncMetadata.markSynced()),
      ),
    );
  }

  private applyWorkItemRemoteData(
    plan: Plan,
    workItemIdValue: string,
    remoteData: WorkItemRemoteData,
  ): Result<Plan, DomainError> {
    const workItem = plan.workItems.find((w) => w.id.value === workItemIdValue);
    if (!workItem) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemIdValue}' not found in plan`,
        ),
      );
    }

    return plan.updateWorkItem(workItem.id, (w) =>
      ok(
        w
          .linkRemote(remoteData.remoteRef)
          .updateSyncMetadata(w.syncMetadata.markSynced()),
      ),
    );
  }
}
