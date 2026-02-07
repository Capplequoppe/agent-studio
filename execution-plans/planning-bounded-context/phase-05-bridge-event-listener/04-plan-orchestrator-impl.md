# Task 5.4: PlanOrchestratorService Implementation

## Title

Implement PlanOrchestratorService

## Description

Implement the application service that orchestrates all plan operations. This is the primary entry point for the API layer to interact with the Planning domain.

## Files

- `src/infrastructure/planning/plan-orchestrator.service.impl.ts`
- `src/infrastructure/planning/plan-orchestrator.service.impl.test.ts`

## Acceptance Criteria

- [ ] Implements `PlanOrchestratorService` interface
- [ ] Injectable NestJS service with `@Inject` for dependencies
- [ ] Plan CRUD:
  - `createPlan`: uses PlanFactory, saves to repository, emits PlanCreatedEvent
  - `getPlan`: loads from repository
  - `getAllPlans`: loads all from repository
  - `deletePlan`: deletes from repository
- [ ] Epic management:
  - `addEpic`: creates Epic entity, adds to Plan aggregate, saves
  - `updateEpic`: updates via Plan aggregate, saves
  - `removeEpic`: removes via Plan aggregate (checks for work items), saves
  - `activateEpic`: transitions epic draft -> active via Plan aggregate, saves
  - `completeEpic`: transitions epic active -> completed via Plan aggregate, saves
  - `cancelEpic`: transitions epic non-terminal -> cancelled via Plan aggregate, saves
- [ ] WorkItem management:
  - `addWorkItem`: creates WorkItem entity, adds to Plan aggregate, saves
  - `updateWorkItem`: updates via Plan aggregate, saves
  - `removeWorkItem`: removes via Plan aggregate (cleans up deps), saves
  - `startWorkItem`: delegates to WorkItemTaskBridge
  - `markWorkItemReady`: transitions work item draft -> ready via Plan aggregate, saves
  - `completeWorkItem`: transitions work item in_progress -> completed via Plan aggregate, saves
  - `failWorkItem`: transitions work item in_progress -> failed via Plan aggregate, saves
  - `cancelWorkItem`: transitions work item non-terminal -> cancelled via Plan aggregate, saves
  - `blockWorkItem`: transitions work item draft/ready -> blocked via Plan aggregate, saves
  - `unblockWorkItem`: transitions work item blocked -> ready via Plan aggregate, saves
- [ ] Dependency management:
  - `addDependency`: adds via Plan aggregate (circular detection), saves
  - `removeDependency`: removes via Plan aggregate, saves
- [ ] All methods return `Result<Plan, DomainError>` for error handling
- [ ] Tests with mocked repositories and bridge

## Test Cases

```typescript
describe('PlanOrchestratorServiceImpl', () => {
  describe('plan CRUD')
  describe('epic management')
    it('should add an epic')
    it('should update an epic')
    it('should remove an epic')
    it('should activate an epic')
    it('should complete an epic')
    it('should cancel an epic')
  describe('work item management')
    it('should add a work item')
    it('should update a work item')
    it('should remove a work item')
    it('should mark work item ready')
    it('should complete a work item')
    it('should fail a work item')
    it('should cancel a work item')
    it('should block a work item')
    it('should unblock a work item')
  describe('dependency management')
  describe('startWorkItem delegates to bridge')
})
```

## DDD / Clean Architecture / SOLID

- **Application Service**: Coordinates domain operations
- **SRP**: Orchestration only, no business logic
- **DIP**: Depends on abstractions (repository, bridge)
