# Task 1.5: WorkItemPriority Value Object

## Title

Create WorkItemPriority value object for the Planning domain

## Description

Implement the `WorkItemPriority` value object. Uses named priority levels (`low`, `medium`, `high`, `critical`) rather than numeric values, as work items represent planning issues rather than execution tasks.

## Files

- `src/domain/planning/value-objects/work-item-priority.ts`
- `src/domain/planning/value-objects/work-item-priority.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<WorkItemPriorityProps>`
- [ ] Valid priorities: `low`, `medium`, `high`, `critical`
- [ ] Export `WorkItemPriorityType` union type
- [ ] Boolean getters: `isLow`, `isMedium`, `isHigh`, `isCritical`
- [ ] Static factory methods for each priority + `default()` returning `medium`
- [ ] `WorkItemPriority.create(value: string)` validates against allowed values
- [ ] Unit tests cover all factory methods, creation, equality

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, equality by value
- **SRP**: Single responsibility - priority classification
