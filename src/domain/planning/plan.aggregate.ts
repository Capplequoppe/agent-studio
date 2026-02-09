import { AggregateRoot } from '../shared/aggregate-root.base.js';
import {
  BusinessRuleError,
  type DomainError,
  DuplicateEntryError,
} from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { Epic } from './epic.entity.js';
import { Dependency } from './value-objects/dependency.js';
import { DependencyGraph } from './value-objects/dependency-graph.vo.js';
import type { EpicId } from './value-objects/epic-id.js';
import type { PlanId } from './value-objects/plan-id.js';
import type { PlanTitle } from './value-objects/plan-title.js';
import type { RemoteRef } from './value-objects/remote-ref.js';
import type { SyncMetadata } from './value-objects/sync-metadata.js';
import type { TaskRef } from './value-objects/task-ref.js';
import type { WorkItemId } from './value-objects/work-item-id.js';
import type { WorkItem } from './work-item.entity.js';

export interface PlanProps {
  id: PlanId;
  title: PlanTitle;
  description: string;
  epics: Epic[];
  workItems: WorkItem[];
  dependencies: Dependency[];
  remoteRef: RemoteRef | undefined;
  syncMetadata: SyncMetadata;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export class Plan extends AggregateRoot<PlanId> {
  private readonly _title: PlanTitle;
  private readonly _description: string;
  private readonly _epics: readonly Epic[];
  private readonly _workItems: readonly WorkItem[];
  private readonly _dependencies: readonly Dependency[];
  private readonly _remoteRef: RemoteRef | undefined;
  private readonly _syncMetadata: SyncMetadata;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  private constructor(props: PlanProps) {
    super(props.id, props.version);
    this._title = props.title;
    this._description = props.description;
    this._epics = [...props.epics];
    this._workItems = [...props.workItems];
    this._dependencies = [...props.dependencies];
    this._remoteRef = props.remoteRef;
    this._syncMetadata = props.syncMetadata;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get title(): PlanTitle {
    return this._title;
  }

  get description(): string {
    return this._description;
  }

  get epics(): readonly Epic[] {
    return this._epics;
  }

  get workItems(): readonly WorkItem[] {
    return this._workItems;
  }

  get dependencies(): readonly Dependency[] {
    return this._dependencies;
  }

  get remoteRef(): RemoteRef | undefined {
    return this._remoteRef;
  }

  get syncMetadata(): SyncMetadata {
    return this._syncMetadata;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  static create(props: PlanProps): Plan {
    return new Plan(props);
  }

  // ── Epic management ──────────────────────────────────────────────

  addEpic(epic: Epic): Result<Plan, DomainError> {
    if (this._epics.some((e) => e.id.equals(epic.id))) {
      return err(new DuplicateEntryError('epicId', epic.id.toString()));
    }

    const parentRef = epic.parentEpicRef;
    if (parentRef && !this._epics.some((e) => e.id.equals(parentRef))) {
      return err(
        new BusinessRuleError(
          'ParentEpicNotFound',
          `Parent epic '${epic.parentEpicRef.toString()}' does not exist in this plan.`,
        ),
      );
    }

    return ok(this.withUpdated({ epics: [...this._epics, epic] }));
  }

  updateEpic(
    epicId: EpicId,
    updater: (epic: Epic) => Result<Epic, DomainError>,
  ): Result<Plan, DomainError> {
    const index = this._epics.findIndex((e) => e.id.equals(epicId));
    if (index === -1) {
      return err(
        new BusinessRuleError(
          'EpicNotFound',
          `Epic '${epicId.toString()}' not found in this plan.`,
        ),
      );
    }

    const epicToUpdate = this._epics[index];
    if (!epicToUpdate) {
      return err(
        new BusinessRuleError(
          'EpicNotFound',
          `Epic '${epicId.toString()}' not found in this plan.`,
        ),
      );
    }

    const updateResult = updater(epicToUpdate);
    if (!updateResult.ok) {
      return updateResult;
    }

    const newEpics = [...this._epics];
    newEpics[index] = updateResult.value;
    return ok(this.withUpdated({ epics: newEpics }));
  }

  removeEpic(epicId: EpicId): Result<Plan, DomainError> {
    if (!this._epics.some((e) => e.id.equals(epicId))) {
      return err(
        new BusinessRuleError(
          'EpicNotFound',
          `Epic '${epicId.toString()}' not found in this plan.`,
        ),
      );
    }

    if (this._workItems.some((w) => w.epicRef.equals(epicId))) {
      return err(
        new BusinessRuleError(
          'EpicHasWorkItems',
          `Cannot remove epic '${epicId.toString()}' because it has work items.`,
        ),
      );
    }

    if (this._epics.some((e) => e.parentEpicRef?.equals(epicId))) {
      return err(
        new BusinessRuleError(
          'EpicHasChildren',
          `Cannot remove epic '${epicId.toString()}' because it has child epics.`,
        ),
      );
    }

    return ok(
      this.withUpdated({
        epics: this._epics.filter((e) => !e.id.equals(epicId)),
      }),
    );
  }

  getEpic(epicId: EpicId): Epic | undefined {
    return this._epics.find((e) => e.id.equals(epicId));
  }

  getRootEpics(): readonly Epic[] {
    return this._epics.filter((e) => e.parentEpicRef === undefined);
  }

  getChildEpics(epicId: EpicId): readonly Epic[] {
    return this._epics.filter((e) => e.parentEpicRef?.equals(epicId));
  }

  getEpicHierarchy(epicId: EpicId): readonly Epic[] {
    const result: Epic[] = [];
    const collectDescendants = (parentId: EpicId): void => {
      for (const epic of this._epics) {
        if (epic.parentEpicRef?.equals(parentId)) {
          result.push(epic);
          collectDescendants(epic.id);
        }
      }
    };
    collectDescendants(epicId);
    return result;
  }

  // ── WorkItem management ──────────────────────────────────────────

  addWorkItem(workItem: WorkItem): Result<Plan, DomainError> {
    if (this._workItems.some((w) => w.id.equals(workItem.id))) {
      return err(new DuplicateEntryError('workItemId', workItem.id.toString()));
    }

    if (!this._epics.some((e) => e.id.equals(workItem.epicRef))) {
      return err(
        new BusinessRuleError(
          'EpicNotFound',
          `Epic '${workItem.epicRef.toString()}' does not exist in this plan.`,
        ),
      );
    }

    return ok(this.withUpdated({ workItems: [...this._workItems, workItem] }));
  }

  updateWorkItem(
    workItemId: WorkItemId,
    updater: (workItem: WorkItem) => Result<WorkItem, DomainError>,
  ): Result<Plan, DomainError> {
    const index = this._workItems.findIndex((w) => w.id.equals(workItemId));
    if (index === -1) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemId.toString()}' not found in this plan.`,
        ),
      );
    }

    const workItemToUpdate = this._workItems[index];
    if (!workItemToUpdate) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemId.toString()}' not found in this plan.`,
        ),
      );
    }

    const updateResult = updater(workItemToUpdate);
    if (!updateResult.ok) {
      return updateResult;
    }

    const newWorkItems = [...this._workItems];
    newWorkItems[index] = updateResult.value;
    return ok(this.withUpdated({ workItems: newWorkItems }));
  }

  removeWorkItem(workItemId: WorkItemId): Result<Plan, DomainError> {
    if (!this._workItems.some((w) => w.id.equals(workItemId))) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemId.toString()}' not found in this plan.`,
        ),
      );
    }

    return ok(
      this.withUpdated({
        workItems: this._workItems.filter((w) => !w.id.equals(workItemId)),
        dependencies: this._dependencies.filter(
          (d) => d.fromId !== workItemId.value && d.toId !== workItemId.value,
        ),
      }),
    );
  }

  getWorkItem(workItemId: WorkItemId): WorkItem | undefined {
    return this._workItems.find((w) => w.id.equals(workItemId));
  }

  getWorkItemsByEpic(epicId: EpicId): readonly WorkItem[] {
    return this._workItems.filter((w) => w.epicRef.equals(epicId));
  }

  getWorkItemByTaskRef(taskRef: TaskRef): WorkItem | undefined {
    return this._workItems.find((w) => w.taskRef?.equals(taskRef));
  }

  // ── Dependency management ────────────────────────────────────────

  addDependency(from: WorkItemId, to: WorkItemId): Result<Plan, DomainError> {
    if (from.value === to.value) {
      return err(
        new BusinessRuleError(
          'SelfDependency',
          'A work item cannot depend on itself.',
        ),
      );
    }

    if (!this._workItems.some((w) => w.id.equals(from))) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${from.toString()}' not found in this plan.`,
        ),
      );
    }

    if (!this._workItems.some((w) => w.id.equals(to))) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${to.toString()}' not found in this plan.`,
        ),
      );
    }

    if (
      this._dependencies.some(
        (d) => d.fromId === from.value && d.toId === to.value,
      )
    ) {
      return err(
        new DuplicateEntryError(
          'dependency',
          `${from.toString()} -> ${to.toString()}`,
        ),
      );
    }

    if (this.hasCircularDependency(from, to)) {
      return err(
        new BusinessRuleError(
          'CircularDependency',
          `Adding dependency ${from.toString()} -> ${to.toString()} would create a circular dependency.`,
        ),
      );
    }

    const dep = Dependency.reconstitute(from.value, to.value);

    return ok(
      this.withUpdated({
        dependencies: [...this._dependencies, dep],
      }),
    );
  }

  removeDependency(
    from: WorkItemId,
    to: WorkItemId,
  ): Result<Plan, DomainError> {
    const exists = this._dependencies.some(
      (d) => d.fromId === from.value && d.toId === to.value,
    );

    if (!exists) {
      return err(
        new BusinessRuleError(
          'DependencyNotFound',
          `Dependency ${from.toString()} -> ${to.toString()} not found.`,
        ),
      );
    }

    return ok(
      this.withUpdated({
        dependencies: this._dependencies.filter(
          (d) => !(d.fromId === from.value && d.toId === to.value),
        ),
      }),
    );
  }

  getBlockers(workItemId: WorkItemId): readonly WorkItem[] {
    const blockerIds = this._dependencies
      .filter((d) => d.fromId === workItemId.value)
      .map((d) => d.toId);

    return this._workItems.filter((w) => blockerIds.includes(w.id.value));
  }

  getBlockedBy(workItemId: WorkItemId): readonly WorkItem[] {
    const blockedIds = this._dependencies
      .filter((d) => d.toId === workItemId.value)
      .map((d) => d.fromId);

    return this._workItems.filter((w) => blockedIds.includes(w.id.value));
  }

  hasCircularDependency(from: WorkItemId, to: WorkItemId): boolean {
    // DFS: Check if there's a path from `to` back to `from` in the existing graph.
    // If so, adding from -> to would create a cycle.
    const visited = new Set<string>();
    const stack = [to.value];

    while (stack.length > 0) {
      const current = stack.pop();
      if (current === undefined) break;
      if (current === from.value) {
        return true;
      }
      if (visited.has(current)) {
        continue;
      }
      visited.add(current);

      for (const dep of this._dependencies) {
        if (dep.fromId === current && !visited.has(dep.toId)) {
          stack.push(dep.toId);
        }
      }
    }

    return false;
  }

  // ── Unblocked item queries ───────────────────────────────────────

  /**
   * Returns work items that can be started (all their blockers are completed).
   * Includes items with no blockers and items where all direct blockers are completed.
   */
  getUnblockedWorkItems(): readonly WorkItem[] {
    return this._workItems.filter((workItem) => {
      const blockers = this.getBlockers(workItem.id);
      return blockers.every((blocker) => blocker.status.isCompleted);
    });
  }

  /**
   * Checks if a work item is blocked by any incomplete dependencies.
   * Returns true if any direct blocker is not completed.
   * Returns false if all blockers are completed or no blockers exist.
   */
  isWorkItemBlocked(workItemId: WorkItemId): boolean {
    const blockers = this.getBlockers(workItemId);
    return blockers.some((blocker) => !blocker.status.isCompleted);
  }

  /**
   * Returns all direct and indirect blockers of a work item.
   * Uses BFS to traverse the dependency graph and collect all transitive blockers.
   * Does not include the work item itself.
   */
  getTransitiveBlockers(workItemId: WorkItemId): readonly WorkItem[] {
    const visited = new Set<string>();
    const result: WorkItem[] = [];
    const queue = [workItemId.value];

    while (queue.length > 0) {
      const currentId = queue.shift();
      if (currentId === undefined) break;
      if (visited.has(currentId)) continue;

      // Don't mark the initial work item as visited yet so we can explore its blockers
      if (currentId !== workItemId.value) {
        visited.add(currentId);
      }

      // Find all direct blockers of the current work item
      const blockerIds = this._dependencies
        .filter((d) => d.fromId === currentId)
        .map((d) => d.toId);

      for (const blockerId of blockerIds) {
        if (!visited.has(blockerId)) {
          const blocker = this._workItems.find((w) => w.id.value === blockerId);
          if (blocker) {
            // Only add to result if not already there
            if (!result.some((w) => w.id.equals(blocker.id))) {
              result.push(blocker);
            }
            queue.push(blockerId);
          }
        }
      }

      // Mark the initial item as visited after we've explored its blockers
      if (currentId === workItemId.value) {
        visited.add(currentId);
      }
    }

    return result;
  }

  /**
   * Returns a dependency graph representation of all work items and their dependencies.
   * The graph structure is suitable for visualization, serialization, and graph algorithms.
   */
  getDependencyGraph(): DependencyGraph {
    // Build nodes from work items
    const nodes = this._workItems.map((workItem) => ({
      workItemId: workItem.id.value,
      status: workItem.status.value,
      isBlocked: this.isWorkItemBlocked(workItem.id),
    }));

    // Build edges from dependencies
    const edges = this._dependencies.map((dep) => ({
      fromId: dep.fromId,
      toId: dep.toId,
    }));

    return DependencyGraph.create(nodes, edges);
  }

  // ── Status validation rules ──────────────────────────────────────

  /**
   * Validates if a work item can be started based on its dependencies.
   * Returns error if any blocker is not completed.
   * Returns ok(true) if all blockers are completed or no blockers exist.
   */
  canStartWorkItem(workItemId: WorkItemId): Result<boolean, DomainError> {
    const workItem = this.getWorkItem(workItemId);
    if (!workItem) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemId.toString()}' not found in this plan.`,
        ),
      );
    }

    const blockers = this.getBlockers(workItemId);
    const incompleteBlockers = blockers.filter((b) => !b.status.isCompleted);

    if (incompleteBlockers.length > 0) {
      const blockerIds = incompleteBlockers.map((b) => b.id.value).join(', ');
      return err(
        new BusinessRuleError(
          'WorkItemBlocked',
          `Cannot start work item '${workItemId.toString()}': blocked by incomplete items [${blockerIds}].`,
        ),
      );
    }

    return ok(true);
  }

  /**
   * Validates if a work item can be completed.
   * Always returns ok(true) for valid work items - dependents don't block completion.
   * Returns error only if work item doesn't exist.
   */
  canCompleteWorkItem(workItemId: WorkItemId): Result<boolean, DomainError> {
    const workItem = this.getWorkItem(workItemId);
    if (!workItem) {
      return err(
        new BusinessRuleError(
          'WorkItemNotFound',
          `Work item '${workItemId.toString()}' not found in this plan.`,
        ),
      );
    }

    return ok(true);
  }

  // ── Plan-level operations ────────────────────────────────────────

  updateDetails(props: { title?: PlanTitle; description?: string }): Plan {
    return this.withUpdated({
      title: props.title ?? this._title,
      description: props.description ?? this._description,
    });
  }

  linkRemote(remoteRef: RemoteRef): Plan {
    return this.withUpdated({ remoteRef });
  }

  updateSyncMetadata(metadata: SyncMetadata): Plan {
    return this.withUpdated({ syncMetadata: metadata });
  }

  // ── Private helpers ──────────────────────────────────────────────

  private withUpdated(overrides: Partial<PlanProps>): Plan {
    return new Plan({
      id: this._id,
      title: this._title,
      description: this._description,
      epics: [...this._epics],
      workItems: [...this._workItems],
      dependencies: [...this._dependencies],
      remoteRef: this._remoteRef,
      syncMetadata: this._syncMetadata,
      createdAt: this._createdAt,
      updatedAt: new Date(),
      version: this.version + 1,
      ...overrides,
    });
  }
}
