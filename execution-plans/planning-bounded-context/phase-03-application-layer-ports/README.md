# Phase 3: Application Layer Ports

## Status: Not Started

## Overview

Define the application-layer port interfaces that sit between the domain and infrastructure layers. These interfaces define the contracts for plan orchestration, bridging to the Task system, local storage, remote sync, and sync coordination.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 3.1 | `01-work-item-task-bridge.md` | WorkItemTaskBridge interface | Not Started |
| 3.2 | `02-plan-orchestrator-service.md` | PlanOrchestratorService interface | Not Started |
| 3.3 | `03-local-plan-storage.md` | LocalPlanStorage interface | Not Started |
| 3.4 | `04-remote-plan-provider.md` | RemotePlanProvider interface | Not Started |
| 3.5 | `05-plan-sync-service.md` | PlanSyncService interface | Not Started |
| 3.6 | `06-application-index.md` | Index barrel file | Not Started |

## Dependencies

- Phase 2: Domain Entities & Aggregate

## Files Created

- `src/application/planning/work-item-task-bridge.ts`
- `src/application/planning/plan-orchestrator.service.ts`
- `src/application/planning/local-plan-storage.ts`
- `src/application/planning/remote-plan-provider.ts`
- `src/application/planning/plan-sync.service.ts`
- `src/application/planning/index.ts`

## Verification

- `pnpm typecheck` passes
- All interfaces are pure (no implementations)
