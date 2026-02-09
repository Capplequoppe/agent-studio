# Task 2.1: Create Dependency Query Service Port

## Status
📋 **Not Started**

## Description

Define a port (interface) for the dependency query service that will be used by the API layer to query unblocked work items and dependency graphs. This establishes the contract between the application and infrastructure layers.

## Acceptance Criteria

- [ ] `IDependencyQueryService` interface created in `/src/application/planning/ports/`
  - Method: `getUnblockedWorkItems(planId: PlanId): Promise<Result<readonly WorkItem[], DomainError>>`
  - Method: `getDependencyGraph(planId: PlanId): Promise<Result<DependencyGraph, DomainError>>`
  - Method: `isWorkItemBlocked(planId: PlanId, workItemId: WorkItemId): Promise<Result<boolean, DomainError>>`
  - Method: `getTransitiveBlockers(planId: PlanId, workItemId: WorkItemId): Promise<Result<readonly WorkItem[], DomainError>>`
- [ ] Return types use async Result pattern
- [ ] Interface exported from application layer index
- [ ] Documentation comments describe each method's purpose
- [ ] TypeScript strict mode compliant

## Test Cases

No direct test cases (this is an interface), but:
- Implementations must satisfy type signature
- Mock implementations used in orchestrator tests

## Files to Create

- `/src/application/planning/ports/dependency-query-service.port.ts`

## Files to Modify

- `/src/application/planning/ports/index.ts` (export interface)

## Additional Notes

- This is a query-only port (no mutations)
- Methods are async to support future database implementations
- Plan ID is always first parameter for consistency
- Return types mirror domain methods but wrapped in Promise for async support
- Port will be implemented by infrastructure layer (future task in Phase 3)
- Use existing Result, DomainError, PlanId, WorkItemId, WorkItem, DependencyGraph types

## How This Contributes to the Overall Plan

This port:
- Decouples API layer from infrastructure implementations
- Enables testability through mock implementations
- Supports future alternative implementations (e.g., database vs in-memory)
- Establishes clear contract for dependency queries

Without this port, API controllers would need to access domain aggregates directly, violating clean architecture boundaries.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Application Layer**: Defines use cases without implementation details
- **Ports**: Interface represents outbound dependency from application layer

### Clean Architecture
- **Dependency Rule**: Port defined in application layer, implemented in infrastructure
- **Testability**: Controllers can use mocks implementing this interface
- **Independence**: Application layer doesn't know about infrastructure details

### Clean Code
- **Intention-Revealing Names**: Method names clearly state query purpose
- **Interface Segregation**: Query-only interface (no mixed responsibilities)
- **Documentation**: Comments explain each method's contract

### SOLID Principles
- **Single Responsibility**: Interface focused solely on dependency queries
- **Open/Closed**: New query methods can be added without breaking implementations
- **Interface Segregation**: Clients only depend on methods they use
- **Dependency Inversion**: High-level application layer defines interface, low-level infrastructure implements
