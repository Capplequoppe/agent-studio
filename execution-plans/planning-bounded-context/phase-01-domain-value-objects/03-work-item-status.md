# Task 1.3: WorkItemStatus Value Object

## Title

Create WorkItemStatus value object for the Planning domain

## Description

Implement the `WorkItemStatus` value object following the pattern of `TaskStatus`. WorkItems have a richer state machine than Tasks, including `draft`, `ready`, `blocked` states in addition to the standard lifecycle states.

## Files

- `src/domain/planning/value-objects/work-item-status.ts`
- `src/domain/planning/value-objects/work-item-status.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<WorkItemStatusProps>` from shared domain
- [ ] Valid statuses: `draft`, `ready`, `in_progress`, `completed`, `failed`, `blocked`, `cancelled`
- [ ] Export `WorkItemStatusType` union type
- [ ] Boolean getters: `isDraft`, `isReady`, `isInProgress`, `isCompleted`, `isFailed`, `isBlocked`, `isCancelled`, `isTerminal`
- [ ] Transition guards: `canStart` (from ready only), `canComplete` (from in_progress), `canFail` (from in_progress), `canCancel` (from non-terminal), `canBlock` (from draft/ready), `canUnblock` (from blocked)
- [ ] Static factory methods for each status
- [ ] `WorkItemStatus.create(value: string)` validates against allowed values
- [ ] Unit tests cover all factory methods, transition guards, equality, and creation validation

## State Machine

```
draft -> ready -> in_progress -> completed
  |        |         |
  |        |         +--------> failed
  |        |         |
  |        |         +--------> cancelled
  |        |
  |        +---> blocked ---> ready (unblock)
  |
  +---> cancelled
```

## Test Cases

```typescript
describe('WorkItemStatus', () => {
  describe('factory methods') // all 7 statuses
  describe('create') // valid string, invalid string
  describe('transition guards') // canStart, canComplete, canFail, canCancel, canBlock, canUnblock
  describe('equals')
})
```

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, encapsulates state machine logic
- **OCP**: New states can be added without modifying existing transition logic
- **SRP**: Single responsibility - work item status management
