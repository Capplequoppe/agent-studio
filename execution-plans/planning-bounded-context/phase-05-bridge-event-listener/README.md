# Phase 5: Bridge & Event Listener

## Status: Not Started

## Overview

Implement the bridge that connects WorkItems to the Task system, the event listener that reacts to Task events, and the orchestrator service that coordinates plan operations. Includes a walking skeleton integration test to catch structural issues early.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 5.1 | `01-planning-constants.md` | DI tokens for planning infrastructure | Not Started |
| 5.2 | `02-work-item-task-bridge-impl.md` | WorkItemTaskBridge implementation | Not Started |
| 5.3 | `03-planning-event-listener.md` | PlanningEventListener | Not Started |
| 5.4 | `04-plan-orchestrator-impl.md` | PlanOrchestratorService implementation | Not Started |
| 5.5 | `05-walking-skeleton-test.md` | Walking skeleton integration test | Not Started |

## Dependencies

- Phase 3: Application Layer Ports
- Phase 4: Persistence Layer

## Files Created

- `src/infrastructure/planning/planning.constants.ts`
- `src/infrastructure/planning/bridge/work-item-task-bridge.impl.ts` + test
- `src/infrastructure/planning/planning-event.listener.ts` + test
- `src/infrastructure/planning/plan-orchestrator.service.impl.ts` + test
- `src/infrastructure/planning/__tests__/walking-skeleton.integration.test.ts`

## Verification

- Bridge creates Tasks when WorkItems are started (with title sanitization)
- Event listener reacts to TaskCompletedEvent and TaskFailedEvent
- Orchestrator coordinates full lifecycle (including epic/work-item status transitions)
- Walking skeleton test validates: create plan -> add epic -> add work item -> start -> complete
- All tests pass with mocked dependencies
