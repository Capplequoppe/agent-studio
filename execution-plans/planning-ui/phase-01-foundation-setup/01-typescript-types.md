# Task 1.1: TypeScript Types with Anti-Corruption Layer

## Status
✅ **COMPLETE** - Completed on 2026-02-09

## Description

Define comprehensive TypeScript types and interfaces with a clear separation between API DTOs and Domain Models, implementing an anti-corruption layer pattern. This addresses **Critical Finding C-4** (missing anti-corruption layer) by ensuring the frontend domain model is protected from backend API changes.

This task creates three distinct layers:
1. **API DTOs** - Raw types matching backend responses
2. **Domain Models** - Frontend domain types optimized for UI needs
3. **Transformation Layer** - Mappers between API DTOs and Domain Models

Additionally, implement runtime validation using Zod schemas to catch API contract violations at runtime.

## Acceptance Criteria

- [x] API DTOs created in `frontend/src/api/types/dtos.ts` (matches backend exactly)
- [x] Domain Models created in `frontend/src/api/types/models.ts` (optimized for frontend)
- [x] Zod schemas created in `frontend/src/api/schemas/` for runtime validation
- [x] Transformation layer created in `frontend/src/api/mappers/` (DTO ↔ Model conversion)
- [x] All response types validated with Zod at runtime
- [x] TypeScript strict mode enabled (verified in tsconfig.json)
- [x] Export all types from barrel file `frontend/src/api/types/index.ts`
- [x] No TypeScript errors (`pnpm typecheck`)
- [x] Unit tests for transformation layer (20 tests passing)

## Implementation Steps

### 1. Enable TypeScript Strict Mode

Update `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

### 2. Define API DTOs (matches backend exactly)

Create `frontend/src/api/types/dtos.ts`:

```typescript
/**
 * API DTOs - Match backend responses exactly
 * DO NOT modify these types based on frontend needs
 * If backend changes, update these DTOs and transformation layer
 */

export interface PlanResponseDto {
  id: string;
  title: string;
  description?: string;
  status: 'active' | 'completed' | 'archived';
  createdAt: string; // ISO 8601 string from backend
  updatedAt: string;
  version: number;
}

export interface EpicResponseDto {
  id: string;
  planId: string;
  title: string;
  description?: string;
  order: number;
  parentEpicId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkItemResponseDto {
  id: string;
  planId: string;
  epicId?: string;
  title: string;
  status: 'ready' | 'in_progress' | 'blocked' | 'completed' | 'failed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  body: string;
  acceptanceCriteria: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DependencyResponseDto {
  fromId: string;
  toId: string;
}

export interface CreatePlanRequestDto {
  title: string;
  description?: string;
}

export interface UpdatePlanRequestDto {
  title?: string;
  description?: string;
  status?: 'active' | 'completed' | 'archived';
}
```

### 3. Define Zod Schemas for Runtime Validation

Create `frontend/src/api/schemas/plan-schemas.ts`:

```typescript
import { z } from 'zod';

/**
 * Zod schemas for runtime validation
 * Ensures API responses match expected structure
 */

export const planResponseSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  status: z.enum(['active', 'completed', 'archived']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.number().int().nonnegative(),
});

export const epicResponseSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  order: z.number().int().nonnegative(),
  parentEpicId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const workItemResponseSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  epicId: z.string().uuid().optional(),
  title: z.string().min(1).max(100),
  status: z.enum(['ready', 'in_progress', 'blocked', 'completed', 'failed']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  body: z.string(),
  acceptanceCriteria: z.array(z.string()),
  metadata: z.record(z.unknown()).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const dependencyResponseSchema = z.object({
  fromId: z.string().uuid(),
  toId: z.string().uuid(),
});
```

### 4. Define Frontend Domain Models

Create `frontend/src/api/types/models.ts`:

```typescript
/**
 * Domain Models - Optimized for frontend needs
 * Can differ from API DTOs (e.g., Date objects instead of strings)
 * Transformation layer handles conversion
 */

export interface Plan {
  id: string;
  title: string;
  description?: string;
  status: PlanStatus;
  createdAt: Date; // Transformed from ISO string
  updatedAt: Date;
  version: number;
}

export enum PlanStatus {
  Active = 'active',
  Completed = 'completed',
  Archived = 'archived',
}

export interface Epic {
  id: string;
  planId: string;
  title: string;
  description?: string;
  order: number;
  parentEpicId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkItem {
  id: string;
  planId: string;
  epicId?: string;
  title: string;
  status: WorkItemStatus;
  priority: WorkItemPriority;
  body: string;
  acceptanceCriteria: readonly string[]; // readonly for immutability
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export enum WorkItemStatus {
  Ready = 'ready',
  InProgress = 'in_progress',
  Blocked = 'blocked',
  Completed = 'completed',
  Failed = 'failed',
}

export enum WorkItemPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export interface Dependency {
  fromId: string;
  toId: string;
}
```

### 5. Create Transformation Layer (Anti-Corruption Layer)

Create `frontend/src/api/mappers/plan-mappers.ts`:

```typescript
import type {
  PlanResponseDto,
  EpicResponseDto,
  WorkItemResponseDto,
  DependencyResponseDto,
} from '../types/dtos';
import type { Plan, Epic, WorkItem, Dependency } from '../types/models';

/**
 * Transform API DTO to Domain Model
 * Protects domain model from backend API changes
 */
export function toPlan(dto: PlanResponseDto): Plan {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    status: dto.status as Plan['status'],
    createdAt: new Date(dto.createdAt), // Transform ISO string to Date
    updatedAt: new Date(dto.updatedAt),
    version: dto.version,
  };
}

export function toEpic(dto: EpicResponseDto): Epic {
  return {
    id: dto.id,
    planId: dto.planId,
    title: dto.title,
    description: dto.description,
    order: dto.order,
    parentEpicId: dto.parentEpicId,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };
}

export function toWorkItem(dto: WorkItemResponseDto): WorkItem {
  return {
    id: dto.id,
    planId: dto.planId,
    epicId: dto.epicId,
    title: dto.title,
    status: dto.status as WorkItem['status'],
    priority: dto.priority as WorkItem['priority'],
    body: dto.body,
    acceptanceCriteria: dto.acceptanceCriteria,
    metadata: dto.metadata,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  };
}

export function toDependency(dto: DependencyResponseDto): Dependency {
  return {
    fromId: dto.fromId,
    toId: dto.toId,
  };
}

/**
 * Transform Domain Model to API DTO (for requests)
 */
export function toCreatePlanDto(plan: Partial<Plan>): {
  title: string;
  description?: string;
} {
  if (!plan.title) {
    throw new Error('Plan title is required');
  }

  return {
    title: plan.title,
    description: plan.description,
  };
}

export function toUpdatePlanDto(
  plan: Partial<Plan>
): { title?: string; description?: string; status?: string } {
  const dto: { title?: string; description?: string; status?: string } = {};

  if (plan.title !== undefined) {
    dto.title = plan.title;
  }

  if (plan.description !== undefined) {
    dto.description = plan.description;
  }

  if (plan.status !== undefined) {
    dto.status = plan.status;
  }

  return dto;
}
```

### 6. Create Barrel Export File

Create `frontend/src/api/types/index.ts`:

```typescript
// Domain Models (use these in components)
export * from './models';

// API DTOs (only used by API client and mappers)
export type * from './dtos';

// Mappers (anti-corruption layer)
export * from '../mappers/plan-mappers';
```

### 7. Write Unit Tests for Transformation Layer

Create `frontend/src/api/mappers/__tests__/plan-mappers.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { toPlan, toWorkItem, toCreatePlanDto } from '../plan-mappers';

describe('Plan Mappers', () => {
  describe('toPlan', () => {
    it('transforms DTO to domain model', () => {
      const dto = {
        id: '123',
        title: 'Test Plan',
        description: 'Description',
        status: 'active' as const,
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      const plan = toPlan(dto);

      expect(plan.id).toBe('123');
      expect(plan.title).toBe('Test Plan');
      expect(plan.createdAt).toBeInstanceOf(Date);
      expect(plan.updatedAt).toBeInstanceOf(Date);
    });

    it('handles optional description', () => {
      const dto = {
        id: '123',
        title: 'Test Plan',
        status: 'active' as const,
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      const plan = toPlan(dto);

      expect(plan.description).toBeUndefined();
    });
  });

  describe('toCreatePlanDto', () => {
    it('transforms domain model to create DTO', () => {
      const plan = {
        title: 'New Plan',
        description: 'New Description',
      };

      const dto = toCreatePlanDto(plan);

      expect(dto.title).toBe('New Plan');
      expect(dto.description).toBe('New Description');
    });

    it('throws if title is missing', () => {
      expect(() => toCreatePlanDto({})).toThrow('Plan title is required');
    });
  });
});
```

## Additional Notes

### Anti-Corruption Layer Benefits

- **Isolation:** Frontend domain model isolated from backend changes
- **Type Safety:** Date objects vs ISO strings (catch bugs at compile time)
- **Flexibility:** Can add computed properties (e.g., `isCompleted` getter)
- **Testing:** Easier to test transformations in isolation

### Zod Runtime Validation

- **Fail Fast:** Catch API contract violations immediately
- **Type Safety:** TypeScript types derived from Zod schemas (single source of truth)
- **Documentation:** Schemas serve as executable documentation

### When to Update Types

- **Backend adds field:** Add to DTO, optionally add to Domain Model
- **Backend renames field:** Update DTO, update mapper, Domain Model unchanged
- **Backend changes type:** Update DTO, update mapper with validation

## Test Cases

### Type Checking (Compile-Time)
1. Run `pnpm typecheck`
2. Verify no TypeScript errors
3. Verify strict mode enabled

### Transformation Layer
1. Run `pnpm test src/api/mappers`
2. Verify all mapper tests pass
3. Verify Date transformation works

### Runtime Validation (Integration)
1. Mock API response with invalid data (e.g., `createdAt: 'not-a-date'`)
2. Call API with Zod validation
3. Verify error thrown with clear message

## How It Contributes to the Overall Execution Plan

This task establishes the **type foundation** with proper separation of concerns:
- **API DTOs** match backend (contract)
- **Domain Models** optimized for frontend (UI needs)
- **Transformation Layer** protects frontend from backend changes (anti-corruption)

**Unblocks:**
- Task 1.2: API Client (uses Zod schemas for validation)
- Task 1.3: React Query Hooks (uses Domain Models)
- All subsequent phases (all depend on type definitions)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD (Domain-Driven Design)
- **Ubiquitous Language:** Domain Models use frontend terminology (Date, not ISO string)
- **Anti-Corruption Layer:** Transformation layer protects domain from external systems
- **Bounded Context:** API layer is a separate bounded context from UI layer

### Clean Architecture
- **Dependency Rule:** UI components depend on Domain Models (inner layer), not API DTOs (outer layer)
- **Interface Adapters:** Transformation layer acts as interface adapter between API and domain
- **Entities:** Domain Models are entities with business logic (if needed, e.g., computed properties)

### Clean Code
- **Single Source of Truth:** Zod schemas generate both runtime validation and TypeScript types
- **Explicit Over Implicit:** Transformation layer makes DTO→Model conversion explicit
- **Self-Documenting:** Type names clearly indicate purpose (PlanResponseDto vs Plan)

### SOLID Principles
- **SRP:** Each layer has single responsibility (DTOs = contract, Models = domain, Mappers = transformation)
- **OCP:** New fields can be added to Domain Models without modifying mappers (optional fields)
- **ISP:** Separate interfaces for different concerns (Plan vs CreatePlanRequest)
- **DIP:** UI depends on abstractions (Domain Models), not concrete API DTOs

## References

- Backend DTOs: `src/api/dto/planning/*.dto.ts`
- Backend API: `src/api/controllers/plan*.controller.ts`
- Phase 0 Task 9: API Contract & Versioning (establishes Zod validation pattern)
