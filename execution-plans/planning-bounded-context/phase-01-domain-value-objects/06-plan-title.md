# Task 1.6: PlanTitle Value Object

## Title

Create PlanTitle value object for the Planning domain

## Description

Implement the `PlanTitle` value object. Similar to the shared `Name` value object but allows spaces and special characters (plan titles are human-readable descriptions like "Planning Bounded Context Implementation"), with a max length of 200 characters.

## Files

- `src/domain/planning/value-objects/plan-title.ts`
- `src/domain/planning/value-objects/plan-title.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<PlanTitleProps>`
- [ ] Min length: 1, Max length: 200
- [ ] Trims whitespace
- [ ] Returns `Result<PlanTitle, InvalidLengthError>` from `create()`
- [ ] Allows spaces, special characters (unlike `Name` which enforces `[a-zA-Z][a-zA-Z0-9_-]*`)
- [ ] Unit tests cover: valid creation, trimming, empty rejection, max length rejection, equality

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, encapsulates validation
- **SRP**: Single responsibility - plan title validation
