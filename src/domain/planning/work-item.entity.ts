import { Entity } from '../shared/entity.base.js';
import { BusinessRuleError } from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { EpicId } from './value-objects/epic-id.js';
import type { PlanTitle } from './value-objects/plan-title.js';
import type { RemoteRef } from './value-objects/remote-ref.js';
import type { SyncMetadata } from './value-objects/sync-metadata.js';
import type { TaskRef } from './value-objects/task-ref.js';
import type { WorkItemId } from './value-objects/work-item-id.js';
import type { WorkItemPriority } from './value-objects/work-item-priority.js';
import { WorkItemStatus } from './value-objects/work-item-status.js';

export interface WorkItemProps {
  id: WorkItemId;
  title: PlanTitle;
  description: string;
  status: WorkItemStatus;
  priority: WorkItemPriority;
  epicRef: EpicId;
  taskRef: TaskRef | undefined;
  remoteRef: RemoteRef | undefined;
  syncMetadata: SyncMetadata;
  acceptanceCriteria: string[];
  files?: string[];
  testCases?: string;
  additionalNotes?: string;
  architectureNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class WorkItem extends Entity<WorkItemId> {
  private readonly _title: PlanTitle;
  private readonly _description: string;
  private readonly _status: WorkItemStatus;
  private readonly _priority: WorkItemPriority;
  private readonly _epicRef: EpicId;
  private readonly _taskRef: TaskRef | undefined;
  private readonly _remoteRef: RemoteRef | undefined;
  private readonly _syncMetadata: SyncMetadata;
  private readonly _acceptanceCriteria: readonly string[];
  private readonly _files: readonly string[] | undefined;
  private readonly _testCases: string | undefined;
  private readonly _additionalNotes: string | undefined;
  private readonly _architectureNotes: string | undefined;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  private constructor(props: WorkItemProps) {
    super(props.id);
    this._title = props.title;
    this._description = props.description;
    this._status = props.status;
    this._priority = props.priority;
    this._epicRef = props.epicRef;
    this._taskRef = props.taskRef;
    this._remoteRef = props.remoteRef;
    this._syncMetadata = props.syncMetadata;
    this._acceptanceCriteria = [...props.acceptanceCriteria];
    this._files = props.files ? [...props.files] : undefined;
    this._testCases = props.testCases;
    this._additionalNotes = props.additionalNotes;
    this._architectureNotes = props.architectureNotes;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get title(): PlanTitle {
    return this._title;
  }

  get description(): string {
    return this._description;
  }

  get status(): WorkItemStatus {
    return this._status;
  }

  get priority(): WorkItemPriority {
    return this._priority;
  }

  get epicRef(): EpicId {
    return this._epicRef;
  }

  get taskRef(): TaskRef | undefined {
    return this._taskRef;
  }

  get remoteRef(): RemoteRef | undefined {
    return this._remoteRef;
  }

  get syncMetadata(): SyncMetadata {
    return this._syncMetadata;
  }

  get acceptanceCriteria(): readonly string[] {
    return this._acceptanceCriteria;
  }

  get files(): readonly string[] | undefined {
    return this._files;
  }

  get testCases(): string | undefined {
    return this._testCases;
  }

  get additionalNotes(): string | undefined {
    return this._additionalNotes;
  }

  get architectureNotes(): string | undefined {
    return this._architectureNotes;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  static create(props: WorkItemProps): WorkItem {
    return new WorkItem(props);
  }

  markReady(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.isDraft) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyBeReadyFromDraft',
          `Cannot mark work item as ready in status '${this._status.value}'. Must be in 'draft' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.ready(),
        updatedAt: new Date(),
      }),
    );
  }

  start(taskRef: TaskRef): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canStart) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyStartFromReady',
          `Cannot start work item in status '${this._status.value}'. Must be in 'ready' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.inProgress(),
        taskRef,
        updatedAt: new Date(),
      }),
    );
  }

  complete(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canComplete) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyCompleteFromInProgress',
          `Cannot complete work item in status '${this._status.value}'. Must be in 'in_progress' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.completed(),
        updatedAt: new Date(),
      }),
    );
  }

  fail(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canFail) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyFailFromInProgress',
          `Cannot fail work item in status '${this._status.value}'. Must be in 'in_progress' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.failed(),
        updatedAt: new Date(),
      }),
    );
  }

  block(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canBlock) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyBlockFromDraftOrReady',
          `Cannot block work item in status '${this._status.value}'. Must be in 'draft' or 'ready' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.blocked(),
        updatedAt: new Date(),
      }),
    );
  }

  unblock(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canUnblock) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyUnblockFromBlocked',
          `Cannot unblock work item in status '${this._status.value}'. Must be in 'blocked' status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.ready(),
        updatedAt: new Date(),
      }),
    );
  }

  cancel(): Result<WorkItem, BusinessRuleError> {
    if (!this._status.canCancel) {
      return err(
        new BusinessRuleError(
          'WorkItemCannotBeCancelled',
          `Cannot cancel work item in status '${this._status.value}'. Must be in a non-terminal status.`,
        ),
      );
    }

    return ok(
      new WorkItem({
        ...this.toProps(),
        status: WorkItemStatus.cancelled(),
        updatedAt: new Date(),
      }),
    );
  }

  updateDetails(props: {
    title?: PlanTitle;
    description?: string;
    priority?: WorkItemPriority;
    acceptanceCriteria?: string[];
    files?: string[];
    testCases?: string;
    additionalNotes?: string;
    architectureNotes?: string;
  }): Result<WorkItem, BusinessRuleError> {
    if (!this._status.isDraft && !this._status.isReady) {
      return err(
        new BusinessRuleError(
          'WorkItemCanOnlyUpdateWhenDraftOrReady',
          `Cannot update work item in status '${this._status.value}'. Must be in 'draft' or 'ready' status.`,
        ),
      );
    }

    const updatedProps: WorkItemProps = {
      ...this.toProps(),
      title: props.title ?? this._title,
      description: props.description ?? this._description,
      priority: props.priority ?? this._priority,
      acceptanceCriteria: props.acceptanceCriteria ?? [
        ...this._acceptanceCriteria,
      ],
      updatedAt: new Date(),
    };

    // Conditionally add execution plan fields to avoid assigning undefined
    if (props.files !== undefined) {
      updatedProps.files = props.files;
    } else if (this._files) {
      updatedProps.files = [...this._files];
    }

    if (props.testCases !== undefined) {
      updatedProps.testCases = props.testCases;
    } else if (this._testCases) {
      updatedProps.testCases = this._testCases;
    }

    if (props.additionalNotes !== undefined) {
      updatedProps.additionalNotes = props.additionalNotes;
    } else if (this._additionalNotes) {
      updatedProps.additionalNotes = this._additionalNotes;
    }

    if (props.architectureNotes !== undefined) {
      updatedProps.architectureNotes = props.architectureNotes;
    } else if (this._architectureNotes) {
      updatedProps.architectureNotes = this._architectureNotes;
    }

    return ok(new WorkItem(updatedProps));
  }

  linkRemote(remoteRef: RemoteRef): WorkItem {
    return new WorkItem({
      ...this.toProps(),
      remoteRef,
      updatedAt: new Date(),
    });
  }

  updateSyncMetadata(metadata: SyncMetadata): WorkItem {
    return new WorkItem({
      ...this.toProps(),
      syncMetadata: metadata,
      updatedAt: new Date(),
    });
  }

  private toProps(): WorkItemProps {
    const props: WorkItemProps = {
      id: this._id,
      title: this._title,
      description: this._description,
      status: this._status,
      priority: this._priority,
      epicRef: this._epicRef,
      taskRef: this._taskRef,
      remoteRef: this._remoteRef,
      syncMetadata: this._syncMetadata,
      acceptanceCriteria: [...this._acceptanceCriteria],
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };

    // Conditionally add execution plan fields to avoid assigning undefined
    if (this._files) props.files = [...this._files];
    if (this._testCases) props.testCases = this._testCases;
    if (this._additionalNotes) props.additionalNotes = this._additionalNotes;
    if (this._architectureNotes)
      props.architectureNotes = this._architectureNotes;

    return props;
  }
}
