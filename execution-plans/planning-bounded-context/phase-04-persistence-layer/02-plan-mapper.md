# Task 4.2: PlanMapper

## Title

Create bidirectional mapper between Plan domain and PlanDto

## Description

Implement mapper functions that convert between the Plan aggregate (with all nested entities and value objects) and the PlanDto format. Follows the pattern of the existing `task.mapper.ts`.

## Files

- `src/infrastructure/persistence/json/mappers/plan.mapper.ts`
- `src/infrastructure/persistence/json/mappers/plan.mapper.test.ts`

## Acceptance Criteria

- [ ] `planToDto(plan: Plan): PlanDto` - Domain -> DTO conversion
- [ ] `dtoToPlan(dto: PlanDto): Result<Plan, DomainError | MappingError>` - DTO -> Domain with validation
- [ ] Helper functions for nested conversions:
  - `epicToDto` / `dtoToEpic`
  - `workItemToDto` / `dtoToWorkItem`
  - `dependencyToDto` / `dtoToDependency`
  - `remoteRefToDto` / `dtoToRemoteRef`
  - `syncMetadataToDto` / `dtoToSyncMetadata`
- [ ] Round-trip test: domain -> DTO -> domain preserves all data
- [ ] Handles undefined/null fields correctly
- [ ] Date serialization/deserialization via ISO 8601

## Test Cases

```typescript
describe('PlanMapper', () => {
  describe('planToDto') // full plan with epics, work items, dependencies
  describe('dtoToPlan') // valid DTO, invalid DTO
  describe('round-trip') // domain -> dto -> domain equality
  describe('edge cases') // empty collections, null remote refs
})
```

## DDD / Clean Architecture / SOLID

- **Mapper Pattern**: Clean boundary between domain and persistence
- **SRP**: Only handles data transformation
- **DIP**: Depends on domain types, not persistence specifics
