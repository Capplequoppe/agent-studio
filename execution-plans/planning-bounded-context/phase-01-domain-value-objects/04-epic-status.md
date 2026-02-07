# Task 1.4: EpicStatus Value Object

## Title

Create EpicStatus value object for the Planning domain

## Description

Implement the `EpicStatus` value object. Epics have a simpler lifecycle than WorkItems: `draft` -> `active` -> `completed`/`cancelled`.

## Files

- `src/domain/planning/value-objects/epic-status.ts`
- `src/domain/planning/value-objects/epic-status.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<EpicStatusProps>`
- [ ] Valid statuses: `draft`, `active`, `completed`, `cancelled`
- [ ] Export `EpicStatusType` union type
- [ ] Boolean getters: `isDraft`, `isActive`, `isCompleted`, `isCancelled`, `isTerminal`
- [ ] Transition guards: `canActivate` (from draft), `canComplete` (from active), `canCancel` (from non-terminal)
- [ ] Static factory methods for each status
- [ ] `EpicStatus.create(value: string)` validates against allowed values
- [ ] Unit tests cover all states, transitions, equality, creation

## State Machine

```
draft -> active -> completed
  |        |
  +--------+----> cancelled
```

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, encapsulates state machine
- **SRP**: Single responsibility - epic lifecycle status
