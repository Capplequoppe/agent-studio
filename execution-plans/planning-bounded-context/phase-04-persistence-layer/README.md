# Phase 4: Persistence Layer

## Status: Not Started

## Overview

Implement the JSON file-based persistence for the Plan aggregate, following the existing patterns in the codebase (BaseJsonRepository, DTOs, Mappers).

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 4.1 | `01-plan-dto.md` | PlanDto definition | Not Started |
| 4.2 | `02-plan-mapper.md` | PlanMapper (domain <-> DTO) | Not Started |
| 4.3 | `03-plan-json-repository.md` | PlanJsonRepository implementation | Not Started |
| 4.4 | `04-persistence-module-updates.md` | Update persistence constants and module | Not Started |

## Dependencies

- Phase 2: Domain Entities & Aggregate
- Phase 3: Application Layer Ports (PlanRepository interface)

## Files Created

- `src/infrastructure/persistence/json/dtos/plan.dto.ts`
- `src/infrastructure/persistence/json/mappers/plan.mapper.ts` + test
- `src/infrastructure/persistence/json/plan-json.repository.ts` + test

## Files Modified

- `src/infrastructure/persistence/persistence.constants.ts`
- `src/infrastructure/persistence/persistence.module.ts`

## Verification

- Mapper round-trip tests pass (domain -> DTO -> domain)
- Repository CRUD tests pass
- `pnpm typecheck` passes
