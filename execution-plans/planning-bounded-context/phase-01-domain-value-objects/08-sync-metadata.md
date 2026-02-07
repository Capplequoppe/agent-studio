# Task 1.8: SyncMetadata Value Object

## Title

Create SyncMetadata value object for the Planning domain

## Description

Implement the `SyncMetadata` value object that tracks synchronization state for granular conflict detection. Tracks when an entity was last synced, last modified locally, last modified remotely, and a remote etag for change detection.

## Files

- `src/domain/planning/value-objects/sync-metadata.ts`
- `src/domain/planning/value-objects/sync-metadata.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<SyncMetadataProps>`
- [ ] Properties: `lastSyncedAt`, `lastModifiedLocally`, `lastModifiedRemotely` (all optional Date), `remoteEtag` (optional string)
- [ ] Computed getters:
  - `hasBeenSynced`: true if lastSyncedAt is set
  - `hasLocalChanges`: true if locally modified after last sync (or never synced but locally modified)
  - `hasRemoteChanges`: true if remotely modified after last sync
  - `hasConflict`: true if both local and remote changes since last sync
- [ ] Factory methods:
  - `SyncMetadata.empty()` - all undefined
  - `SyncMetadata.create(props)` - from explicit values
- [ ] Mutation methods (return new instance):
  - `markLocallyModified()` - sets lastModifiedLocally to now
  - `markRemotelyModified(etag?)` - sets lastModifiedRemotely to now
  - `markSynced(etag?)` - sets lastSyncedAt to now
- [ ] Unit tests cover: empty creation, change detection, conflict detection, mutation methods

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable (mutation methods return new instances)
- **SRP**: Single responsibility - sync state tracking
- **Domain Logic**: Conflict detection is a core business rule
