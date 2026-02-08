# Task 4.1: PlanDto

## Title

Create PlanDto for JSON persistence

## Description

Define the DTO interface that represents a Plan aggregate in JSON format. This is the serialized format used by the JSON file-based repository. Must include nested DTOs for Epics, WorkItems, Dependencies, RemoteRefs, and SyncMetadata.

## Files

- `src/infrastructure/persistence/json/dtos/plan.dto.ts`

## Acceptance Criteria

- [ ] `PlanDto` interface with all Plan properties as primitive types:
  ```typescript
  interface PlanDto {
    id: string;
    title: string;
    description: string;
    epics: EpicDto[];
    workItems: WorkItemDto[];
    dependencies: DependencyDto[];
    remoteRef: RemoteRefDto | null;
    syncMetadata: SyncMetadataDto;
    createdAt: string; // ISO 8601
    updatedAt: string;
    version: number; // optimistic concurrency
  }
  ```
- [ ] `EpicDto` nested interface
- [ ] `WorkItemDto` nested interface
- [ ] `DependencyDto` nested interface
- [ ] `RemoteRefDto` nested interface
- [ ] `SyncMetadataDto` nested interface
- [ ] All dates as ISO 8601 strings, all IDs as plain strings

## DDD / Clean Architecture / SOLID

- **DTO**: Data Transfer Object decouples domain from persistence format
- **SRP**: Only describes serialized shape
