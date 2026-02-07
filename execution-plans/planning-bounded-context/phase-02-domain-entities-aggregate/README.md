# Phase 2: Domain Entities & Aggregate

## Status: Not Started

## Overview

Create the core domain entities (WorkItem, Epic) and the Plan aggregate root, along with the factory, repository interface, domain events, and domain module.

**Note**: Task 2.3 (Plan Aggregate) is the largest task in this phase with ~20 methods spanning epic management, work item management, and dependency management. It includes optimistic concurrency control (version increment on every mutation). Consider implementing the three method groups (epic, work-item, dependency) incrementally within the task rather than all at once.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 2.1 | `01-work-item-entity.md` | WorkItem entity | Not Started |
| 2.2 | `02-epic-entity.md` | Epic entity | Not Started |
| 2.3 | `03-plan-aggregate.md` | Plan aggregate root (with optimistic concurrency) | Not Started |
| 2.4 | `04-plan-factory.md` | PlanFactory | Not Started |
| 2.5 | `05-plan-repository.md` | PlanRepository interface | Not Started |
| 2.6 | `06-domain-events.md` | Domain events | Not Started |
| 2.7 | `07-planning-module.md` | Planning domain module | Not Started |

## Dependencies

- Phase 1: Domain Value Objects

## Files Created

- `src/domain/planning/work-item.entity.ts` + test
- `src/domain/planning/epic.entity.ts` + test
- `src/domain/planning/plan.aggregate.ts` + test
- `src/domain/planning/plan.factory.ts` + test
- `src/domain/planning/plan.repository.ts`
- `src/domain/planning/events/*.ts` + index
- `src/domain/planning/planning.module.ts`

## Verification

- All entity, aggregate, and factory tests pass
- Plan enforces dependency graph invariants (circular dependency detection)
- Plan enforces epic hierarchy invariants
- Optimistic concurrency: every mutation increments version
- `pnpm typecheck` passes
