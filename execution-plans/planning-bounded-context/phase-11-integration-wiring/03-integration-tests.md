# Task 11.3: Integration Tests

## Title

Create integration tests for Planning bounded context

## Description

Create integration tests that verify the full flow: Plan creation, epic and work item management, task bridge integration, markdown round-trip, and sync with mocked providers.

## Files

- `src/infrastructure/planning/planning.integration.test.ts`

## Acceptance Criteria

- [ ] **Plan lifecycle test**:
  1. Create plan
  2. Add epic
  3. Add work items to epic
  4. Add dependency between work items
  5. Mark work item as ready
  6. Start work item (bridge creates Task)
  7. Simulate task completion
  8. Verify work item status updated to completed
- [ ] **Dependency graph test**:
  1. Create plan with multiple work items
  2. Add dependencies
  3. Attempt circular dependency (rejected)
  4. Remove work item (dependencies cleaned up)
- [ ] **Markdown round-trip test**:
  1. Create full plan with epics and work items
  2. Export to markdown via MarkdownPlanStorage
  3. Import from markdown
  4. Verify data preserved
- [ ] **Sync mock test**:
  1. Create plan
  2. Publish to mocked remote provider
  3. Verify remote refs updated
  4. Pull from mocked remote
  5. Verify sync metadata updated
- [ ] Tests use temporary directories and in-memory dependencies where possible

## Test Cases

```typescript
describe('Planning Integration', () => {
  describe('full plan lifecycle')
  describe('dependency graph invariants')
  describe('markdown round-trip')
  describe('sync with mocked providers')
})
```

## DDD / Clean Architecture / SOLID

- **Integration Testing**: Verifies cross-layer behavior
- **Test Pyramid**: Higher-level tests complement unit tests
