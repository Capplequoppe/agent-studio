# Task 4.2: Create Enhanced Dependency DTOs

## Status
📋 **Not Started**

## Description

Design and implement Data Transfer Objects (DTOs) for dependency-related API responses. These DTOs provide a clean, versioned API contract that decouples the REST API from internal domain models.

## Acceptance Criteria

- [ ] `DependencyGraphResponseDto` class created
  - Properties: nodes (array), edges (array)
  - Nested DTOs: DependencyGraphNodeDto, DependencyGraphEdgeDto
  - Swagger decorators for documentation
- [ ] `DependencyGraphNodeDto` class created
  - Properties: workItemId, title, status, isBlocked
  - All fields documented with @ApiProperty
- [ ] `DependencyGraphEdgeDto` class created
  - Properties: fromId, toId
  - Documentation explains dependency direction
- [ ] `UnblockedItemsResponseDto` class created
  - Property: items (array of WorkItemResponseDto)
  - Uses existing WorkItemResponseDto
- [ ] `BlockedStatusResponseDto` class created
  - Properties: isBlocked (boolean), blockerCount (number)
  - Simple response for blocked status queries
- [ ] `BlockersResponseDto` class created
  - Property: blockers (array of WorkItemResponseDto)
  - Uses existing WorkItemResponseDto
- [ ] Mapper functions created in `/src/api/planning/mappers/`
  - `toDependencyGraphResponseDto(graph: DependencyGraph, workItems: readonly WorkItem[])`
  - `toUnblockedItemsResponseDto(items: readonly WorkItem[])`
  - `toBlockedStatusResponseDto(isBlocked: boolean, blockers: readonly WorkItem[])`
  - `toBlockersResponseDto(blockers: readonly WorkItem[])`
- [ ] All DTOs have unit tests
- [ ] Mapper functions have unit tests
- [ ] DTOs follow existing naming conventions

## DTO Structure Examples

### DependencyGraphResponseDto
```typescript
export class DependencyGraphResponseDto {
  @ApiProperty({ type: [DependencyGraphNodeDto] })
  nodes: DependencyGraphNodeDto[];

  @ApiProperty({ type: [DependencyGraphEdgeDto] })
  edges: DependencyGraphEdgeDto[];
}

export class DependencyGraphNodeDto {
  @ApiProperty()
  workItemId: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ enum: ['todo', 'in-progress', 'completed', 'blocked'] })
  status: string;

  @ApiProperty()
  isBlocked: boolean;
}

export class DependencyGraphEdgeDto {
  @ApiProperty({ description: 'Work item that is depended upon' })
  fromId: string;

  @ApiProperty({ description: 'Work item that depends on fromId' })
  toId: string;
}
```

### BlockedStatusResponseDto
```typescript
export class BlockedStatusResponseDto {
  @ApiProperty({ description: 'Whether the work item is blocked by incomplete dependencies' })
  isBlocked: boolean;

  @ApiProperty({ description: 'Number of incomplete blockers' })
  blockerCount: number;
}
```

## Test Cases

### Test: toDependencyGraphResponseDto()
1. **Given** domain DependencyGraph with nodes and edges
   - **When** mapping to DTO
   - **Then** returns DependencyGraphResponseDto with correct structure

2. **Given** empty graph
   - **When** mapping to DTO
   - **Then** returns DTO with empty arrays

### Test: toBlockedStatusResponseDto()
1. **Given** isBlocked=true and 2 blockers
   - **When** mapping to DTO
   - **Then** returns DTO with isBlocked=true, blockerCount=2

2. **Given** isBlocked=false and 0 blockers
   - **When** mapping to DTO
   - **Then** returns DTO with isBlocked=false, blockerCount=0

### Test: toUnblockedItemsResponseDto()
1. **Given** array of domain WorkItems
   - **When** mapping to DTO
   - **Then** returns DTO with items array

### Test: toBlockersResponseDto()
1. **Given** array of blocker WorkItems
   - **When** mapping to DTO
   - **Then** returns DTO with blockers array

## Files to Create

- `/src/api/planning/dto/dependency-graph.dto.ts`
- `/src/api/planning/dto/blocked-status.dto.ts`
- `/src/api/planning/dto/unblocked-items.dto.ts`
- `/src/api/planning/dto/blockers.dto.ts`
- `/src/api/planning/mappers/dependency-graph.mapper.ts`
- `/src/api/planning/mappers/dependency-graph.mapper.test.ts`

## Files to Modify

- `/src/api/planning/dto/index.ts` (export new DTOs)
- `/src/api/planning/mappers/index.ts` (export new mappers)

## Additional Notes

- Use existing WorkItemResponseDto for work item representations (don't duplicate)
- Follow class-validator and class-transformer conventions
- Use @ApiProperty for Swagger docs on all fields
- Mappers are pure functions (no side effects)
- DTOs should be serialization-friendly (plain objects)
- Include JSDoc comments explaining DTO purpose and usage
- Consider API versioning (future: v2 DTOs for breaking changes)
- Status enum should match domain WorkItemStatus values
- Graph DTO structure optimized for frontend consumption (nodes + edges format)
- Blocker count calculated from array length in mapper

## How This Contributes to the Overall Plan

These DTOs:
- Provide stable API contract independent of domain model changes
- Enable API versioning without breaking clients
- Optimize response structure for frontend consumption
- Document API responses through Swagger/OpenAPI

Without proper DTOs, API clients would be tightly coupled to internal domain model structure.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Anti-Corruption Layer**: DTOs prevent domain model leakage to API clients
- **Published Language**: DTOs define stable contract for external systems

### Clean Architecture
- **Dependency Flow**: DTOs in API layer map from domain models
- **Separation of Concerns**: API concerns (JSON structure) separate from domain concerns
- **Testability**: Mappers can be unit tested independently

### Clean Code
- **Intention-Revealing Names**: DTO names clearly indicate their purpose
- **Data Transfer Object**: Pure data structures with no behavior
- **Documentation**: Swagger decorators provide inline API docs

### SOLID Principles
- **Single Responsibility**: Each DTO represents one API response structure
- **Open/Closed**: New DTOs can be added without modifying existing ones
- **Dependency Inversion**: Controllers depend on mapper abstractions
