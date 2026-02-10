# Phase 1: Foundation & Setup (REVISED)

## Status: Complete ✅ (All 8 Tasks Complete)

## Overview

This phase establishes a comprehensive foundation for the Planning UI with TypeScript strict mode, API client with versioning and validation, React Query hooks with optimistic updates, routing with error boundaries, skeleton loaders, and component patterns. This groundwork has been significantly enhanced based on expert panel review to address critical gaps.

**Key Changes from Original Plan:**
- **Expanded from 5 to 8 tasks** to address critical findings
- **Added anti-corruption layer** between API and domain models (Task 1.1)
- **Added environment variable support** and API versioning (Task 1.2)
- **Added cache key strategy** and optimistic update patterns (Task 1.3)
- **Added 404 handling** and error boundaries per route (Task 1.4)
- **Simplified base components** to build-as-needed approach (Task 1.5)
- **Added TypeScript strict mode** configuration (Task 1.6 - NEW)
- **Added skeleton loaders** for all async operations (Task 1.7 - NEW, moved from Phase 10)
- **Added error boundary hierarchy** for graceful degradation (Task 1.8 - NEW)

## Goals

- Define TypeScript types with anti-corruption layer (DTOs ↔ Domain Models)
- Create robust API client with versioning, validation, and retry logic
- Set up React Query hooks with hierarchical cache keys and optimistic updates
- Configure routing with 404 handling and error boundaries
- Define component patterns (implement as-needed in Phase 2+)
- Configure TypeScript strict mode for compile-time safety
- Implement skeleton loaders for perceived performance
- Establish error boundary hierarchy for graceful error handling

## Tasks

1. **01-anti-corruption-layer.md** ✅ **COMPLETE** - TypeScript types with Zod schemas, DTOs, Domain Models, and transformation layer (REVISED from 01-typescript-types.md)
2. **02-api-client.md** ✅ **COMPLETE** - API client with environment variables, versioning (/api/v1/), response validation, retry logic (REVISED)
3. **03-react-query-hooks.md** ✅ **COMPLETE** - React Query hooks with hierarchical cache keys, optimistic updates, rollback UX (REVISED)
4. **04-routing-structure.md** ✅ **COMPLETE** - Routing with 404 handling, error boundaries per route, UUID validation (REVISED)
5. **05-base-components.md** ✅ **COMPLETE** - Component patterns with build-as-needed philosophy, utility functions (SIMPLIFIED)
6. **06-typescript-strict-mode.md** ✅ **COMPLETE** (completed as part of Task 1.1) - TypeScript strict mode configuration with comprehensive compiler options (NEW)
7. **07-loading-states-skeletons.md** ✅ **COMPLETE** - Skeleton loaders for all async operations, loading state wrapper (NEW, moved from Phase 10)
8. **08-error-boundary-hierarchy.md** ✅ **COMPLETE** - Root, route, section, widget error boundaries with Sentry integration (NEW)

## Dependencies

### External Dependencies
- `@tanstack/react-query` - Server state management
- `@tanstack/react-query-devtools` - Query debugging
- `axios` - HTTP client
- `react-router-dom` - Routing
- `zod` - Runtime validation
- `react-error-boundary` - Error boundaries
- `@sentry/react` - Error reporting (optional)
- `clsx` - Class name merging
- `tailwind-merge` - Tailwind class merging

### Internal Dependencies
- Phase 0 Task 2: Environment Configuration (VITE_API_BASE_URL)
- Phase 0 Task 7: State Management Architecture (React Query configuration)
- Phase 0 Task 9: API Contract & Versioning (Zod validation pattern)

## Acceptance Criteria

### Core Infrastructure
- [x] TypeScript strict mode enabled with zero errors
- [x] All API responses validated with Zod schemas
- [x] Anti-corruption layer transforms DTOs to Domain Models
- [x] API client uses environment variable for base URL
- [x] API client adds /api/v1/ versioning prefix
- [x] API client retries on 5xx errors with exponential backoff

### React Query
- [x] Hierarchical cache keys respect aggregate boundaries
- [x] Optimistic updates implemented for all mutations
- [x] Rollback UX with toast notifications on error
- [x] Cache invalidation strategy documented

### Routing & Error Handling
- [x] Routes defined for `/plans`, `/plans/:id/*` with nested tabs
- [x] 404 handling with catch-all route
- [x] Error boundary per route (ErrorBoundary wrapping Planning routes)
- [x] Error fallback component with recovery actions

### Loading States
- [x] Skeleton loaders created for list, card, text, table patterns
- [x] LoadingState wrapper component created
- [x] Cumulative Layout Shift (CLS) < 0.1

### Component Patterns
- [x] Component patterns documented (Button, Modal, Input, etc.)
- [x] Utility functions implemented (formatters, validators, constants)
- [x] Component placeholder files created (implement in Phase 2)

### Quality Checks
- [x] No TypeScript errors (`pnpm typecheck`)
- [x] No lint errors (`pnpm lint`)
- [x] Unit tests pass for transformation layer
- [x] Unit tests pass for retry logic
- [x] Unit tests pass for error boundaries

## Verification

```bash
# Type checking (strict mode)
pnpm typecheck

# Linting
pnpm lint

# Unit tests
pnpm test

# Dev server runs without errors
pnpm dev

# Manual tests:
# 1. Navigate to http://localhost:5173/plans
#    - Should show skeleton loaders while loading
#    - Should render plans list when data loads
# 2. Navigate to /plans/invalid-id
#    - Should show error boundary with helpful message
# 3. Navigate to /invalid-route
#    - Should show 404 page with "Go Home" link
# 4. Open React Query DevTools
#    - Verify cache keys follow hierarchical pattern: ['plans'], ['plans', id]
```

## Architecture Decisions

### Anti-Corruption Layer (Task 1.1)

**Decision:** Separate API DTOs from Domain Models with transformation layer

**Rationale:**
- Backend may change API structure without coordinating with frontend
- Frontend domain model can evolve independently
- Date objects easier to work with than ISO strings

**Example:**
```typescript
// API DTO (matches backend exactly)
interface PlanResponseDto {
  createdAt: string; // ISO 8601 string
}

// Domain Model (optimized for frontend)
interface Plan {
  createdAt: Date; // Native Date object
}

// Transformation layer protects domain from API changes
function toPlan(dto: PlanResponseDto): Plan {
  return { createdAt: new Date(dto.createdAt) };
}
```

### Hierarchical Cache Keys (Task 1.3)

**Decision:** Use hierarchical cache keys respecting aggregate boundaries

**Pattern:** `['plans', planId, 'epics', epicId]`

**Rationale:**
- Respects DDD aggregate boundaries (Plan → Epics → WorkItems)
- Easy invalidation (invalidate `['plans', id]` to refetch all plan data)
- No accidental invalidation (invalidating plan doesn't invalidate unrelated data)

### Build-as-Needed Components (Task 1.5)

**Decision:** Define component patterns upfront, implement as-needed in Phase 2+

**Rationale:**
- Prevents over-engineering (building components that may never be used)
- Faster initial setup (less code to write)
- Design based on actual requirements (not guesses)

### Error Boundary Hierarchy (Task 1.8)

**Decision:** Four levels of error boundaries (Root, Route, Section, Widget)

**Rationale:**
- Isolate errors to smallest possible scope
- Prevent full app crashes from component errors
- Different fallback UIs for different error severities

## Notes

- This phase focuses on **infrastructure**, not UI implementation
- UI components will be implemented incrementally in Phase 2+ (build-as-needed)
- All API calls must use validated request helpers (get, post, patch, del)
- All React Query mutations must implement optimistic updates with rollback
- All async operations must show skeleton loaders (not spinners)

## Estimated Duration

**1.5 weeks** (revised from 1 week due to additional tasks)

- Task 1.1: 1 day (anti-corruption layer)
- Task 1.2: 1 day (API client with retry logic)
- Task 1.3: 1 day (React Query hooks with optimistic updates)
- Task 1.4: 0.5 day (routing with error boundaries)
- Task 1.5: 0.5 day (component patterns documentation)
- Task 1.6: 0.5 day (TypeScript strict mode)
- Task 1.7: 1 day (skeleton loaders)
- Task 1.8: 1 day (error boundary hierarchy)

**Total:** 7.5 days (~1.5 weeks)
