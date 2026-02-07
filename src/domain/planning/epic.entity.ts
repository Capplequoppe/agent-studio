import { Entity } from '../shared/entity.base.js';
import { BusinessRuleError } from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { EpicId } from './value-objects/epic-id.js';
import { EpicStatus } from './value-objects/epic-status.js';
import type { PlanTitle } from './value-objects/plan-title.js';
import type { RemoteRef } from './value-objects/remote-ref.js';
import type { SyncMetadata } from './value-objects/sync-metadata.js';

export interface EpicProps {
  id: EpicId;
  title: PlanTitle;
  description: string;
  status: EpicStatus;
  order: number;
  parentEpicRef: EpicId | undefined;
  remoteRef: RemoteRef | undefined;
  syncMetadata: SyncMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export class Epic extends Entity<EpicId> {
  private readonly _title: PlanTitle;
  private readonly _description: string;
  private readonly _status: EpicStatus;
  private readonly _order: number;
  private readonly _parentEpicRef: EpicId | undefined;
  private readonly _remoteRef: RemoteRef | undefined;
  private readonly _syncMetadata: SyncMetadata;
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  private constructor(props: EpicProps) {
    super(props.id);
    this._title = props.title;
    this._description = props.description;
    this._status = props.status;
    this._order = props.order;
    this._parentEpicRef = props.parentEpicRef;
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

  get status(): EpicStatus {
    return this._status;
  }

  get order(): number {
    return this._order;
  }

  get parentEpicRef(): EpicId | undefined {
    return this._parentEpicRef;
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

  static create(props: EpicProps): Epic {
    return new Epic(props);
  }

  activate(): Result<Epic, BusinessRuleError> {
    if (!this._status.canActivate) {
      return err(
        new BusinessRuleError(
          'EpicCanOnlyActivateFromDraft',
          `Cannot activate epic in status '${this._status.value}'. Must be in 'draft' status.`,
        ),
      );
    }

    return ok(
      new Epic({
        ...this.toProps(),
        status: EpicStatus.active(),
        updatedAt: new Date(),
      }),
    );
  }

  complete(): Result<Epic, BusinessRuleError> {
    if (!this._status.canComplete) {
      return err(
        new BusinessRuleError(
          'EpicCanOnlyCompleteFromActive',
          `Cannot complete epic in status '${this._status.value}'. Must be in 'active' status.`,
        ),
      );
    }

    return ok(
      new Epic({
        ...this.toProps(),
        status: EpicStatus.completed(),
        updatedAt: new Date(),
      }),
    );
  }

  cancel(): Result<Epic, BusinessRuleError> {
    if (!this._status.canCancel) {
      return err(
        new BusinessRuleError(
          'EpicCannotBeCancelled',
          `Cannot cancel epic in status '${this._status.value}'. Must be in a non-terminal status.`,
        ),
      );
    }

    return ok(
      new Epic({
        ...this.toProps(),
        status: EpicStatus.cancelled(),
        updatedAt: new Date(),
      }),
    );
  }

  updateDetails(props: {
    title?: PlanTitle;
    description?: string;
    order?: number;
  }): Result<Epic, BusinessRuleError> {
    if (!this._status.isDraft) {
      return err(
        new BusinessRuleError(
          'EpicCanOnlyUpdateWhenDraft',
          `Cannot update epic in status '${this._status.value}'. Must be in 'draft' status.`,
        ),
      );
    }

    return ok(
      new Epic({
        ...this.toProps(),
        title: props.title ?? this._title,
        description: props.description ?? this._description,
        order: props.order ?? this._order,
        updatedAt: new Date(),
      }),
    );
  }

  linkRemote(remoteRef: RemoteRef): Epic {
    return new Epic({
      ...this.toProps(),
      remoteRef,
      updatedAt: new Date(),
    });
  }

  updateSyncMetadata(metadata: SyncMetadata): Epic {
    return new Epic({
      ...this.toProps(),
      syncMetadata: metadata,
      updatedAt: new Date(),
    });
  }

  private toProps(): EpicProps {
    return {
      id: this._id,
      title: this._title,
      description: this._description,
      status: this._status,
      order: this._order,
      parentEpicRef: this._parentEpicRef,
      remoteRef: this._remoteRef,
      syncMetadata: this._syncMetadata,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };
  }
}
