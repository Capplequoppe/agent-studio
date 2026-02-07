# Task 3.5: PlanSyncService Interface

## Title

Create PlanSyncService port interface

## Description

Define the interface for bidirectional sync coordination between local plans and remote platforms. Handles conflict detection and resolution.

## Files

- `src/application/planning/plan-sync.service.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface SyncConflict {
    entityType: 'epic' | 'workItem';
    entityId: string;
    localVersion: unknown;
    remoteVersion: unknown;
  }

  interface SyncResult {
    success: boolean;
    published: number;
    pulled: number;
    conflicts: SyncConflict[];
  }

  interface PlanSyncService {
    publishToRemote(planId: PlanId, provider: RemoteProviderType, projectId: string): Promise<Result<SyncResult, DomainError>>;
    pullFromRemote(planId: PlanId, provider: RemoteProviderType, projectId: string): Promise<Result<SyncResult, DomainError>>;
    sync(planId: PlanId, provider: RemoteProviderType, projectId: string): Promise<Result<SyncResult, DomainError>>;
    resolveConflict(planId: PlanId, entityId: string, resolution: 'local' | 'remote'): Promise<Result<Plan, DomainError>>;
  }
  ```
- [ ] `publishToRemote`: push local changes to remote
- [ ] `pullFromRemote`: pull remote changes to local
- [ ] `sync`: bidirectional with conflict detection (last-write-wins by default)
- [ ] `resolveConflict`: manual conflict resolution

## DDD / Clean Architecture / SOLID

- **Port**: Abstraction for sync coordination
- **SRP**: Sync logic separated from remote provider specifics
- **DIP**: Application layer defines the contract
