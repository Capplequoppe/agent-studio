# ~~Phase 5: Event-Driven Auto-Unblocking~~ **DEFERRED TO v2.0**

## Status
❌ **DEFERRED** - Removed from MVP

> **Expert Panel Decision**: 2026-02-09
> **Consensus**: UNANIMOUS (All 4 experts agreed)
> **Finding**: C-8 (Critical) - Scope Creep + UX Ambiguity

## Deferral Rationale

This phase was removed from MVP scope based on **unanimous 4-expert consensus**:

- **DevOps Engineer**: "30% operational overhead (event debugging, monitoring) for 0% user value (logging-only)"
- **QA Lead**: "Untestable - logging-only behavior has no user-facing acceptance criteria"
- **Product Owner**: "Building infrastructure without defined user behavior = textbook scope creep"
- **Systems Architect**: "Event-driven system without actual auto-unblocking = over-engineering (YAGNI violation)"

### Why Deferred

1. **No User-Facing Value**: Task 5.2 explicitly states "logging only for now" with "future enhancement: automatically update status". This means the event infrastructure provides zero visible benefit to users.

2. **Operational Complexity**: Event-driven architecture adds:
   - Event handler debugging complexity
   - Monitoring requirements (event lag, failures)
   - Async error handling
   - Performance overhead (every completion triggers query)

3. **UX Ambiguity**: Domain has `blocked` status in enum, but who/what sets it? When does auto-unblocking happen? What notifications do users receive? None of these questions are answered.

4. **Alternative Solution**: Task 3.5 (Observability) provides audit logging and metrics without event infrastructure (1% of complexity, 100% of value).

### When to Revisit

Consider reimplementing Phase 5 when:

1. **User-facing behavior defined**: Decide if events should:
   - Automatically transition blocked items to `todo` status?
   - Send notifications to users (email, Slack, webhook)?
   - Both?

2. **User demand validated**: Analytics show users need automatic unblocking (not just manual queries).

3. **Full implementation scoped**: Not just logging, but complete workflow with:
   - Automatic status transitions
   - User notifications
   - Conflict resolution (what if user already started blocked item?)
   - Undo/rollback capability

4. **Operational readiness**: Team has capacity to support 30% additional debugging/monitoring overhead.

## ~~Overview~~ (Original Scope - Deferred)

This phase implements event-driven workflows that automatically detect and react to dependency status changes. When a blocking work item is completed, the system emits events that trigger listeners to update dependent work items.

## Goals

- Emit domain events when dependencies change
- Implement event listeners for automatic unblocking
- Maintain loose coupling via event-driven architecture
- Support future automation workflows

## Tasks

1. **[Task 5.1: Add Domain Events for Dependency Changes](./01-domain-events-dependency-changes.md)**
   - Define WorkItemCompletedEvent domain event
   - Emit events from Plan aggregate on status changes
   - Use existing EventEmitter2 infrastructure

2. **[Task 5.2: Implement Event Listener for Auto-Unblocking](./02-event-listener-auto-unblocking.md)**
   - Create listener that reacts to WorkItemCompletedEvent
   - Query for newly unblocked work items
   - Log auto-unblocking actions (no automatic status changes yet)

## Dependencies

- **Requires**: Phase 1 (domain), Phase 2 (application), Phase 3 (infrastructure) completed
- **Blocks**: None (final phase for dependency tracking)

## Success Criteria

- [ ] Domain events defined and emitted
- [ ] Event listeners registered and handling events
- [ ] Integration tests validate event flow
- [ ] Event-driven architecture documented
- [ ] No tight coupling between event publishers and listeners

## Design Principles

- **Event-Driven Architecture**: Loose coupling via asynchronous events
- **Domain Events**: Business-meaningful events from domain layer
- **Separation of Concerns**: Event handling isolated from domain logic

## Estimated Effort

**2 tasks, ~4-6 hours**

## Phase Completion Checklist

- [ ] All task markdown files marked as complete
- [ ] All tests passing (unit + integration)
- [ ] Code review completed (ensure event-driven patterns followed)
- [ ] Event flow documented with sequence diagrams
- [ ] Phase README updated with outcomes
