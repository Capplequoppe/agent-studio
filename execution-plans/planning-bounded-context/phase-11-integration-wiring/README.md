# Phase 11: Integration & Wiring

## Status: Not Started

## Overview

Wire everything together in the application root: update AppModule and ApiModule, create integration tests that verify the full flow end-to-end.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 11.1 | `01-app-module-updates.md` | Update AppModule with Planning modules | Not Started |
| 11.2 | `02-api-module-updates.md` | Update ApiModule with Planning controllers | Not Started |
| 11.3 | `03-integration-tests.md` | Integration tests for full flows | Not Started |
| 11.4 | `04-final-verification.md` | Final build, lint, test verification | Not Started |

## Dependencies

- All previous phases (1-10)

## Files Modified

- `src/app.module.ts`
- `src/api/api.module.ts`

## Files Created

- Integration test files (co-located or in separate test directory)

## Verification

- `pnpm build` passes with no TypeScript errors
- `pnpm lint` and `pnpm format` pass
- `pnpm typecheck` passes
- `pnpm test` passes (all unit + integration tests)
- Full integration flow works: create plan -> add epics -> add work items -> start work item -> Task completes -> WorkItem status updates
