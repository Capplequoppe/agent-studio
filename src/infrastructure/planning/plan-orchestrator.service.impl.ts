import { Inject, Injectable } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class, not just the type
import { EventEmitter2 } from '@nestjs/event-emitter';
import type {
  AddEpicInput,
  AddWorkItemInput,
  CreatePlanInput,
  PlanOrchestratorService,
  UpdateEpicInput,
  UpdatePlanInput,
  UpdateWorkItemInput,
} from '../../application/planning/plan-orchestrator.service.js';
import type { WorkItemTaskBridge } from '../../application/planning/work-item-task-bridge.js';
import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { Epic } from '../../domain/planning/epic.entity.js';
import { PlanCreatedEvent } from '../../domain/planning/events/index.js';
import type { Plan } from '../../domain/planning/plan.aggregate.js';
import { createPlan } from '../../domain/planning/plan.factory.js';
import type { PlanRepository } from '../../domain/planning/plan.repository.js';
import type { DependencyGraph } from '../../domain/planning/value-objects/dependency-graph.vo.js';
import type { EpicId as EpicIdType } from '../../domain/planning/value-objects/epic-id.js';
import { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../domain/planning/value-objects/epic-status.js';
import type { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../domain/planning/value-objects/work-item-body.vo.js';
import type { WorkItemId as WorkItemIdType } from '../../domain/planning/value-objects/work-item-id.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../domain/planning/work-item.entity.js';
import {
  AggregateNotFoundError,
  type DomainError,
} from '../../domain/shared/errors/domain-errors.js';
import { err, isOk, ok, type Result } from '../../domain/shared/result.js';
import { PLAN_REPOSITORY } from '../persistence/persistence.constants.js';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { DependencyMetricsService } from './observability/metrics.service.js';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { StructuredLoggerService } from './observability/structured-logger.service.js';
import { WORK_ITEM_TASK_BRIDGE } from './planning.constants.js';

@Injectable()
export class PlanOrchestratorServiceImpl implements PlanOrchestratorService {
  constructor(
    @Inject(PLAN_REPOSITORY)
    private readonly planRepository: PlanRepository,
    @Inject(WORK_ITEM_TASK_BRIDGE)
    private readonly bridge: WorkItemTaskBridge,
    private readonly eventEmitter: EventEmitter2,
    private readonly metricsService: DependencyMetricsService,
    private readonly logger: StructuredLoggerService,
  ) {}

  // ── Plan CRUD ─────────────────────────────────────────────────────

  async createPlan(input: CreatePlanInput): Promise<Result<Plan, DomainError>> {
    const planResult = createPlan(input);
    if (!isOk(planResult)) {
      return planResult;
    }

    await this.planRepository.save(planResult.value);

    this.eventEmitter.emit(
      PlanCreatedEvent.eventName,
      new PlanCreatedEvent(planResult.value.id),
    );

    return planResult;
  }

  async getPlan(planId: PlanId): Promise<Plan | null> {
    return this.planRepository.findById(planId);
  }

  async getAllPlans(): Promise<Plan[]> {
    return this.planRepository.findAll();
  }

  async updatePlan(
    planId: PlanId,
    input: UpdatePlanInput,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    // Validate title if provided
    let titleResult: PlanTitle | undefined;
    if (input.title) {
      const titleValidation = PlanTitle.create(input.title);
      if (!isOk(titleValidation)) {
        return titleValidation;
      }
      titleResult = titleValidation.value;
    }

    // Build update object conditionally for exactOptionalPropertyTypes
    const updateProps: { title?: PlanTitle; description?: string } = {};
    if (titleResult) updateProps.title = titleResult;
    if (input.description !== undefined)
      updateProps.description = input.description;

    // Update plan details
    const updatedPlan = plan.updateDetails(updateProps);

    await this.planRepository.save(updatedPlan);

    return ok(updatedPlan);
  }

  async deletePlan(planId: PlanId): Promise<void> {
    await this.planRepository.delete(planId);
  }

  // ── Epic management ───────────────────────────────────────────────

  async addEpic(
    planId: PlanId,
    input: AddEpicInput,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const epicIdResult = input.id
      ? EpicId.create(input.id)
      : ok(EpicId.generate());
    if (!isOk(epicIdResult)) {
      return epicIdResult;
    }

    const titleResult = PlanTitle.create(input.title);
    if (!isOk(titleResult)) {
      return titleResult;
    }

    let parentEpicRef: EpicIdType | undefined;
    if (input.parentEpicRef) {
      const parentResult = EpicId.create(input.parentEpicRef);
      if (!isOk(parentResult)) {
        return parentResult;
      }
      parentEpicRef = parentResult.value;
    }

    const now = new Date();
    const epic = Epic.create({
      id: epicIdResult.value,
      title: titleResult.value,
      description: input.description,
      status: EpicStatus.draft(),
      order: input.order,
      parentEpicRef,
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      createdAt: now,
      updatedAt: now,
    });

    const addResult = plan.addEpic(epic);
    if (!isOk(addResult)) {
      return addResult;
    }

    await this.planRepository.save(addResult.value);
    return addResult;
  }

  async updateEpic(
    planId: PlanId,
    epicId: EpicIdType,
    input: UpdateEpicInput,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    let title: PlanTitle | undefined;
    if (input.title !== undefined) {
      const titleResult = PlanTitle.create(input.title);
      if (!isOk(titleResult)) {
        return titleResult;
      }
      title = titleResult.value;
    }

    const details: { title?: PlanTitle; description?: string; order?: number } =
      {};
    if (title !== undefined) {
      details.title = title;
    }
    if (input.description !== undefined) {
      details.description = input.description;
    }
    if (input.order !== undefined) {
      details.order = input.order;
    }

    const updateResult = plan.updateEpic(epicId, (epic) =>
      epic.updateDetails(details),
    );
    if (!isOk(updateResult)) {
      return updateResult;
    }

    await this.planRepository.save(updateResult.value);
    return updateResult;
  }

  async removeEpic(
    planId: PlanId,
    epicId: EpicIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const removeResult = plan.removeEpic(epicId);
    if (!isOk(removeResult)) {
      return removeResult;
    }

    await this.planRepository.save(removeResult.value);
    return removeResult;
  }

  async activateEpic(
    planId: PlanId,
    epicId: EpicIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateEpic(epicId, (epic) => epic.activate());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async completeEpic(
    planId: PlanId,
    epicId: EpicIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateEpic(epicId, (epic) => epic.complete());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async cancelEpic(
    planId: PlanId,
    epicId: EpicIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateEpic(epicId, (epic) => epic.cancel());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  // ── WorkItem management ───────────────────────────────────────────

  async addWorkItem(
    planId: PlanId,
    input: AddWorkItemInput,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const workItemIdResult = input.id
      ? WorkItemId.create(input.id)
      : ok(WorkItemId.generate());
    if (!isOk(workItemIdResult)) {
      return workItemIdResult;
    }

    const titleResult = PlanTitle.create(input.title);
    if (!isOk(titleResult)) {
      return titleResult;
    }

    const epicIdResult = EpicId.create(input.epicId);
    if (!isOk(epicIdResult)) {
      return epicIdResult;
    }

    let priority = WorkItemPriority.default();
    if (input.priority) {
      const priorityResult = WorkItemPriority.create(input.priority);
      if (!isOk(priorityResult)) {
        return priorityResult;
      }
      priority = priorityResult.value;
    }

    // Create body from description
    const bodyResult = WorkItemBody.create(input.description);
    if (!isOk(bodyResult)) {
      return bodyResult;
    }

    // Create metadata if execution plan fields are provided
    let metadata: WorkItemMetadata | undefined;
    if (
      input.files ||
      input.testCases ||
      input.additionalNotes ||
      input.architectureNotes
    ) {
      const data: Record<string, unknown> = {};
      if (input.files) data.files = input.files;
      if (input.testCases) data.testCases = input.testCases;
      if (input.additionalNotes) data.additionalNotes = input.additionalNotes;
      if (input.architectureNotes)
        data.architectureNotes = input.architectureNotes;

      const metadataResult = WorkItemMetadata.create('execution-plan', data);
      if (!isOk(metadataResult)) {
        return metadataResult;
      }
      metadata = metadataResult.value;
    }

    const now = new Date();
    const workItem = WorkItem.create({
      id: workItemIdResult.value,
      title: titleResult.value,
      description: input.description,
      status: WorkItemStatus.draft(),
      priority,
      epicRef: epicIdResult.value,
      taskRef: undefined,
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      acceptanceCriteria: input.acceptanceCriteria ?? [],
      body: bodyResult.value,
      metadata,
      createdAt: now,
      updatedAt: now,
    });

    const addResult = plan.addWorkItem(workItem);
    if (!isOk(addResult)) {
      return addResult;
    }

    await this.planRepository.save(addResult.value);
    return addResult;
  }

  async updateWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
    input: UpdateWorkItemInput,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    let title: PlanTitle | undefined;
    if (input.title !== undefined) {
      const titleResult = PlanTitle.create(input.title);
      if (!isOk(titleResult)) {
        return titleResult;
      }
      title = titleResult.value;
    }

    let priority: WorkItemPriority | undefined;
    if (input.priority !== undefined) {
      const priorityResult = WorkItemPriority.create(input.priority);
      if (!isOk(priorityResult)) {
        return priorityResult;
      }
      priority = priorityResult.value;
    }

    // Handle body update
    let body: WorkItemBody | undefined;
    if (input.description !== undefined) {
      const bodyResult = WorkItemBody.create(input.description);
      if (!isOk(bodyResult)) {
        return bodyResult;
      }
      body = bodyResult.value;
    }

    // Handle metadata update - if any execution plan field is provided
    let metadata: WorkItemMetadata | undefined;
    if (
      input.files !== undefined ||
      input.testCases !== undefined ||
      input.additionalNotes !== undefined ||
      input.architectureNotes !== undefined
    ) {
      // Get existing work item to merge with existing metadata
      const workItem = plan.getWorkItem(workItemId);
      if (!workItem) {
        return err(new AggregateNotFoundError('WorkItem', workItemId.value));
      }

      const existingData = workItem.getExecutionPlanMetadata() || {};
      const data: Record<string, unknown> = { ...existingData };

      // Update only provided fields, handle null to clear
      if (input.files !== undefined) {
        if (input.files === null) {
          delete data.files;
        } else {
          data.files = input.files;
        }
      }
      if (input.testCases !== undefined) {
        if (input.testCases === null) {
          delete data.testCases;
        } else {
          data.testCases = input.testCases;
        }
      }
      if (input.additionalNotes !== undefined) {
        if (input.additionalNotes === null) {
          delete data.additionalNotes;
        } else {
          data.additionalNotes = input.additionalNotes;
        }
      }
      if (input.architectureNotes !== undefined) {
        if (input.architectureNotes === null) {
          delete data.architectureNotes;
        } else {
          data.architectureNotes = input.architectureNotes;
        }
      }

      // Only create metadata if there's data
      if (Object.keys(data).length > 0) {
        const metadataResult = WorkItemMetadata.create('execution-plan', data);
        if (!isOk(metadataResult)) {
          return metadataResult;
        }
        metadata = metadataResult.value;
      }
    }

    const details: {
      title?: PlanTitle;
      description?: string;
      priority?: WorkItemPriority;
      acceptanceCriteria?: string[];
      body?: WorkItemBody;
      metadata?: WorkItemMetadata;
    } = {};
    if (title !== undefined) {
      details.title = title;
    }
    if (input.description !== undefined) {
      details.description = input.description;
    }
    if (priority !== undefined) {
      details.priority = priority;
    }
    if (input.acceptanceCriteria !== undefined) {
      details.acceptanceCriteria = input.acceptanceCriteria;
    }
    if (body !== undefined) {
      details.body = body;
    }
    if (metadata !== undefined) {
      details.metadata = metadata;
    }

    const updateResult = plan.updateWorkItem(workItemId, (wi) =>
      wi.updateDetails(details),
    );
    if (!isOk(updateResult)) {
      return updateResult;
    }

    await this.planRepository.save(updateResult.value);
    return updateResult;
  }

  async removeWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const removeResult = plan.removeWorkItem(workItemId);
    if (!isOk(removeResult)) {
      return removeResult;
    }

    await this.planRepository.save(removeResult.value);
    return removeResult;
  }

  async startWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
    identityId: IdentityId,
  ): Promise<Result<Plan, DomainError>> {
    const bridgeResult = await this.bridge.startWorkItem(
      planId,
      workItemId,
      identityId,
    );
    if (!isOk(bridgeResult)) {
      return bridgeResult;
    }

    // Reload the plan after the bridge has updated it
    const updatedPlan = await this.planRepository.findById(planId);
    if (!updatedPlan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    return ok(updatedPlan);
  }

  async markWorkItemReady(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.markReady());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async completeWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.complete());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async failWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
    _error?: string,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.fail());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async cancelWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.cancel());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async blockWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.block());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async unblockWorkItem(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.updateWorkItem(workItemId, (wi) => wi.unblock());
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  // ── Dependency management ─────────────────────────────────────────

  async addDependency(
    planId: PlanId,
    from: WorkItemIdType,
    to: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.addDependency(from, to);
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  async removeDependency(
    planId: PlanId,
    from: WorkItemIdType,
    to: WorkItemIdType,
  ): Promise<Result<Plan, DomainError>> {
    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const result = plan.removeDependency(from, to);
    if (!isOk(result)) {
      return result;
    }

    await this.planRepository.save(result.value);
    return result;
  }

  // ── Dependency queries ────────────────────────────────────────────

  async getUnblockedWorkItems(
    planId: PlanId,
  ): Promise<Result<readonly WorkItem[], DomainError>> {
    const startTime = Date.now();
    const correlationId = this.logger.generateCorrelationId();

    this.logger.debug(
      'Unblocked items query started',
      'PlanOrchestratorService',
      {
        correlationId,
        planId: planId.value,
      },
    );

    try {
      const plan = await this.planRepository.findById(planId);
      if (!plan) {
        this.metricsService.recordQueryError(
          'unblocked_items',
          'plan_not_found',
        );
        this.logger.warn(
          'Plan not found for unblocked items query',
          'PlanOrchestratorService',
          {
            correlationId,
            planId: planId.value,
          },
        );
        return err(new AggregateNotFoundError('Plan', planId.value));
      }

      const workItems = plan.getUnblockedWorkItems();
      const durationMs = Date.now() - startTime;

      this.metricsService.recordQuery(
        'unblocked_items',
        durationMs,
        planId.value,
        plan.workItems.length,
      );

      this.logger.log(
        'Unblocked items query succeeded',
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          workItemCount: plan.workItems.length,
          unblockedCount: workItems.length,
          queryDurationMs: durationMs,
        },
      );

      return ok(workItems);
    } catch (error) {
      const durationMs = Date.now() - startTime;
      this.logger.error(
        'Unblocked items query exception',
        error instanceof Error ? error.stack : String(error),
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          queryDurationMs: durationMs,
        },
      );
      throw error;
    }
  }

  async getDependencyGraph(
    planId: PlanId,
  ): Promise<Result<DependencyGraph, DomainError>> {
    const startTime = Date.now();
    const correlationId = this.logger.generateCorrelationId();

    this.logger.debug(
      'Dependency graph query started',
      'PlanOrchestratorService',
      {
        correlationId,
        planId: planId.value,
      },
    );

    try {
      const plan = await this.planRepository.findById(planId);
      if (!plan) {
        this.metricsService.recordQueryError(
          'dependency_graph',
          'plan_not_found',
        );
        this.logger.warn(
          'Plan not found for dependency graph query',
          'PlanOrchestratorService',
          {
            correlationId,
            planId: planId.value,
          },
        );
        return err(new AggregateNotFoundError('Plan', planId.value));
      }

      const graph = plan.getDependencyGraph();
      const durationMs = Date.now() - startTime;

      this.metricsService.recordQuery(
        'dependency_graph',
        durationMs,
        planId.value,
        plan.workItems.length,
      );

      this.metricsService.recordDependencyGraphSize(
        graph.nodes.length,
        graph.edges.length,
      );

      this.logger.log(
        'Dependency graph query succeeded',
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          workItemCount: plan.workItems.length,
          dependencyCount: plan.dependencies.length,
          nodeCount: graph.nodes.length,
          edgeCount: graph.edges.length,
          queryDurationMs: durationMs,
        },
      );

      return ok(graph);
    } catch (error) {
      const durationMs = Date.now() - startTime;
      this.logger.error(
        'Dependency graph query exception',
        error instanceof Error ? error.stack : String(error),
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          queryDurationMs: durationMs,
        },
      );
      throw error;
    }
  }

  async isWorkItemBlocked(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<boolean, DomainError>> {
    const correlationId = this.logger.generateCorrelationId();

    this.logger.debug(
      'Blocked status check started',
      'PlanOrchestratorService',
      {
        correlationId,
        planId: planId.value,
        workItemId: workItemId.value,
      },
    );

    const plan = await this.planRepository.findById(planId);
    if (!plan) {
      this.metricsService.recordQueryError('blocked_status', 'plan_not_found');
      this.logger.warn(
        'Plan not found for blocked status check',
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          workItemId: workItemId.value,
        },
      );
      return err(new AggregateNotFoundError('Plan', planId.value));
    }

    const isBlocked = plan.isWorkItemBlocked(workItemId);
    const blockers = plan.getBlockers(workItemId);

    this.logger.log('Blocked status checked', 'PlanOrchestratorService', {
      correlationId,
      planId: planId.value,
      workItemId: workItemId.value,
      isBlocked,
      blockerCount: blockers.length,
    });

    return ok(isBlocked);
  }

  async getTransitiveBlockers(
    planId: PlanId,
    workItemId: WorkItemIdType,
  ): Promise<Result<readonly WorkItem[], DomainError>> {
    const startTime = Date.now();
    const correlationId = this.logger.generateCorrelationId();

    this.logger.debug(
      'Transitive blockers query started',
      'PlanOrchestratorService',
      {
        correlationId,
        planId: planId.value,
        workItemId: workItemId.value,
      },
    );

    try {
      const plan = await this.planRepository.findById(planId);
      if (!plan) {
        this.metricsService.recordQueryError(
          'transitive_blockers',
          'plan_not_found',
        );
        this.logger.warn(
          'Plan not found for transitive blockers query',
          'PlanOrchestratorService',
          {
            correlationId,
            planId: planId.value,
            workItemId: workItemId.value,
          },
        );
        return err(new AggregateNotFoundError('Plan', planId.value));
      }

      const blockers = plan.getTransitiveBlockers(workItemId);
      const durationMs = Date.now() - startTime;

      this.metricsService.recordQuery(
        'transitive_blockers',
        durationMs,
        planId.value,
        plan.workItems.length,
      );

      this.logger.log(
        'Transitive blockers query succeeded',
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          workItemId: workItemId.value,
          workItemCount: plan.workItems.length,
          blockerCount: blockers.length,
          queryDurationMs: durationMs,
        },
      );

      return ok(blockers);
    } catch (error) {
      const durationMs = Date.now() - startTime;
      this.logger.error(
        'Transitive blockers query exception',
        error instanceof Error ? error.stack : String(error),
        'PlanOrchestratorService',
        {
          correlationId,
          planId: planId.value,
          workItemId: workItemId.value,
          queryDurationMs: durationMs,
        },
      );
      throw error;
    }
  }
}
