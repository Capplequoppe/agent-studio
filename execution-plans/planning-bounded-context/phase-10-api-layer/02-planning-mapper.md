# Task 10.2: Planning Mapper

## Title

Create API mapper for Planning domain <-> DTO conversion

## Description

Implement mapper functions that convert between Planning domain entities and API response DTOs. Follows the pattern of `task.mapper.ts` in the API layer.

## Files

- `src/api/mappers/planning.mapper.ts`
- `src/api/mappers/planning.mapper.test.ts`

## Acceptance Criteria

- [ ] `planToResponseDto(plan: Plan): PlanResponseDto`
- [ ] `epicToResponseDto(epic: Epic): EpicResponseDto`
- [ ] `workItemToResponseDto(workItem: WorkItem): WorkItemResponseDto`
- [ ] `dependencyToResponseDto(dep: Dependency): DependencyResponseDto`
- [ ] Maps all properties correctly including:
  - Nested epics and work items within plan response
  - Optional fields (remoteRef, taskRef, sessionRef)
  - Date serialization to ISO 8601
  - Value object extraction (`.value` accessors)
- [ ] Tests verify correct mapping for full plans with nested data

## Test Cases

```typescript
describe('PlanningMapper', () => {
  it('should map plan to response DTO')
  it('should map epic to response DTO')
  it('should map work item to response DTO')
  it('should handle optional fields')
})
```

## DDD / Clean Architecture / SOLID

- **Mapper Pattern**: Clean boundary between API and domain
- **SRP**: Only handles API-level data transformation
