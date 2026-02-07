# Task 5.5: Walking Skeleton Integration Test

## Title

Create walking skeleton integration test for Plan lifecycle

## Description

Create an early integration test that verifies the core end-to-end flow works before proceeding with the remaining infrastructure phases. This catches structural issues (DI wiring, event flow, bridge behavior) early rather than deferring all integration testing to Phase 11.

## Files

- `src/infrastructure/planning/planning.walking-skeleton.test.ts`

## Acceptance Criteria

- [ ] Test verifies the core happy path:
  1. Create Plan via PlanFactory
  2. Add Epic to Plan
  3. Add WorkItem to Epic
  4. Mark WorkItem as ready
  5. Start WorkItem via bridge (creates Task, links taskRef)
  6. Simulate TaskCompletedEvent via EventEmitter2
  7. Verify WorkItem status transitions to completed
- [ ] Uses in-memory/temporary repositories (no filesystem dependency)
- [ ] Mocks are minimal -- tests real DI wiring as much as possible
- [ ] Test acts as a "smoke test" for the bridge-event-listener pipeline
- [ ] Documents known limitations that will be addressed in Phase 11

## Test Cases

```typescript
describe('Planning Walking Skeleton', () => {
  it('should complete full plan lifecycle: create -> start work item -> task completes -> work item completed')
  it('should handle task failure: work item transitions to failed')
})
```

## DDD / Clean Architecture / SOLID

- **Integration Testing**: Early feedback on cross-layer wiring
- **Fail Fast**: Catches structural issues before investing in Phases 6-10
