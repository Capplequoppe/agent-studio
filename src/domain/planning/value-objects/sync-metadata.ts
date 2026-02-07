import { ValueObject } from '../../shared/value-object.base.js';

interface SyncMetadataProps {
  lastSyncedAt: Date | undefined;
  lastModifiedLocally: Date | undefined;
  lastModifiedRemotely: Date | undefined;
  remoteEtag: string | undefined;
}

export class SyncMetadata extends ValueObject<SyncMetadataProps> {
  private constructor(props: SyncMetadataProps) {
    super(props);
  }

  get lastSyncedAt(): Date | undefined {
    return this.props.lastSyncedAt
      ? new Date(this.props.lastSyncedAt.getTime())
      : undefined;
  }

  get lastModifiedLocally(): Date | undefined {
    return this.props.lastModifiedLocally
      ? new Date(this.props.lastModifiedLocally.getTime())
      : undefined;
  }

  get lastModifiedRemotely(): Date | undefined {
    return this.props.lastModifiedRemotely
      ? new Date(this.props.lastModifiedRemotely.getTime())
      : undefined;
  }

  get remoteEtag(): string | undefined {
    return this.props.remoteEtag;
  }

  get hasBeenSynced(): boolean {
    return this.props.lastSyncedAt !== undefined;
  }

  get hasLocalChanges(): boolean {
    if (!this.props.lastModifiedLocally || !this.props.lastSyncedAt) {
      return this.props.lastModifiedLocally !== undefined;
    }
    return this.props.lastModifiedLocally > this.props.lastSyncedAt;
  }

  get hasRemoteChanges(): boolean {
    if (!this.props.lastModifiedRemotely || !this.props.lastSyncedAt) {
      return this.props.lastModifiedRemotely !== undefined;
    }
    return this.props.lastModifiedRemotely > this.props.lastSyncedAt;
  }

  get hasConflict(): boolean {
    return this.hasLocalChanges && this.hasRemoteChanges;
  }

  static empty(): SyncMetadata {
    return new SyncMetadata({
      lastSyncedAt: undefined,
      lastModifiedLocally: undefined,
      lastModifiedRemotely: undefined,
      remoteEtag: undefined,
    });
  }

  static create(props: {
    lastSyncedAt?: Date;
    lastModifiedLocally?: Date;
    lastModifiedRemotely?: Date;
    remoteEtag?: string;
  }): SyncMetadata {
    return new SyncMetadata({
      lastSyncedAt: props.lastSyncedAt
        ? new Date(props.lastSyncedAt.getTime())
        : undefined,
      lastModifiedLocally: props.lastModifiedLocally
        ? new Date(props.lastModifiedLocally.getTime())
        : undefined,
      lastModifiedRemotely: props.lastModifiedRemotely
        ? new Date(props.lastModifiedRemotely.getTime())
        : undefined,
      remoteEtag: props.remoteEtag,
    });
  }

  markLocallyModified(): SyncMetadata {
    return new SyncMetadata({
      ...this.props,
      lastModifiedLocally: new Date(),
    });
  }

  markRemotelyModified(etag?: string): SyncMetadata {
    return new SyncMetadata({
      ...this.props,
      lastModifiedRemotely: new Date(),
      remoteEtag: etag ?? this.props.remoteEtag,
    });
  }

  markSynced(etag?: string): SyncMetadata {
    const now = new Date();
    return new SyncMetadata({
      lastSyncedAt: now,
      lastModifiedLocally: this.props.lastModifiedLocally,
      lastModifiedRemotely: this.props.lastModifiedRemotely,
      remoteEtag: etag ?? this.props.remoteEtag,
    });
  }

  override toString(): string {
    return `SyncMetadata(synced=${this.props.lastSyncedAt?.toISOString() ?? 'never'})`;
  }
}
