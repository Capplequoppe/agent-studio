# Task 3.4: RemotePlanProvider Interface

## Title

Create RemotePlanProvider port interface

## Description

Define the interface for syncing Plans with remote platforms (GitLab, GitHub). Each provider handles the specific API interactions for its platform.

## Files

- `src/application/planning/remote-plan-provider.ts`

## Acceptance Criteria

- [ ] Interface definition:
  ```typescript
  interface RemotePlanProvider {
    readonly providerType: RemoteProviderType;

    publishPlan(plan: Plan, projectId: string): Promise<Result<Plan, DomainError>>;
    pullPlan(planId: PlanId, projectId: string, remoteRef: RemoteRef): Promise<Result<Plan, DomainError>>;

    publishEpic(epic: Epic, projectId: string): Promise<Result<RemoteRef, DomainError>>;
    pullEpic(remoteRef: RemoteRef): Promise<Result<EpicRemoteData, DomainError>>;

    publishWorkItem(workItem: WorkItem, projectId: string, epicRemoteRef?: RemoteRef): Promise<Result<RemoteRef, DomainError>>;
    pullWorkItem(remoteRef: RemoteRef): Promise<Result<WorkItemRemoteData, DomainError>>;

    updateWorkItemStatus(remoteRef: RemoteRef, status: WorkItemStatusType): Promise<Result<void, DomainError>>;
  }
  ```
- [ ] `EpicRemoteData` and `WorkItemRemoteData` types for data pulled from remote
- [ ] Provider-specific data mapped to domain types by the implementation

## DDD / Clean Architecture / SOLID

- **Port**: Abstract boundary for remote platform integration
- **Strategy Pattern**: Different providers implement the same interface
- **DIP**: Application layer depends on abstraction, not GitLab/GitHub specifics
