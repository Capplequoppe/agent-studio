# Task 10.1: Planning DTOs

## Title

Create Request/Response DTOs for Planning API

## Description

Define all request and response DTOs for the Planning API endpoints, with Swagger decorators for documentation.

## Files

- `src/api/dto/planning.dto.ts`

## Acceptance Criteria

- [ ] Request DTOs:
  - `CreatePlanRequestDto` (title, description)
  - `UpdatePlanRequestDto` (title?, description?)
  - `AddEpicRequestDto` (title, description, order?, parentEpicId?)
  - `UpdateEpicRequestDto` (title?, description?, order?)
  - `AddWorkItemRequestDto` (title, description, epicId, priority?, acceptanceCriteria?)
  - `UpdateWorkItemRequestDto` (title?, description?, priority?, acceptanceCriteria?)
  - `AddDependencyRequestDto` (fromWorkItemId, toWorkItemId)
  - `SyncRequestDto` (provider, projectId)
  - `ResolveConflictRequestDto` (entityId, resolution: 'local' | 'remote')
- [ ] Response DTOs:
  - `PlanResponseDto` (full plan with nested epics and work items)
  - `EpicResponseDto` (epic data)
  - `WorkItemResponseDto` (work item data)
  - `DependencyResponseDto` (from, to)
  - `SyncResultResponseDto` (success, published, pulled, conflicts)
  - `SyncConflictResponseDto` (entityType, entityId)
- [ ] All DTOs use `@ApiProperty` / `@ApiPropertyOptional` decorators
- [ ] Use `!` non-null assertion for required fields (matching existing pattern)

## DDD / Clean Architecture / SOLID

- **DTO Pattern**: Decouples API contract from domain model
- **SRP**: Only describes HTTP request/response shapes
