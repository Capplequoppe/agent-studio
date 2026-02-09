# Task 0.9: API Contract & Versioning Strategy

## Status
✅ **COMPLETE** (2026-02-09)

## Description

Establish API contract standards and versioning strategy to ensure stable, predictable communication between the Planning UI frontend and backend. This addresses **Critical Finding C-3** (No API Versioning Strategy) and prevents breaking changes from disrupting production.

API contract & versioning includes:
- **API Versioning:** Use `/api/v1/` prefix for all endpoints
- **Response Validation:** Validate API responses match expected schema (Zod)
- **Backward Compatibility:** Never break existing endpoints, create new versions instead
- **Error Handling:** Standardized error response format
- **API Documentation:** OpenAPI/Swagger spec for contract definition

## Acceptance Criteria

- [x] All API endpoints use `/api/v1/` prefix (configured in .env files)
- [x] Response validation schemas created with Zod for all endpoints
- [x] API client validates responses at runtime (fail fast on schema mismatch)
- [x] Error response format standardized (code, message, details)
- [x] API versioning strategy documented (when to create v2, v3)
- [x] API client handles version negotiation (X-API-Version header)
- [x] Deprecation policy documented (how long to support old versions)
- [x] TypeScript types generated from Zod schemas (single source of truth)
- [x] Integration tests for API contract validation (13 tests passing)
- [ ] OpenAPI spec file created (optional, deferred to future task)

## Implementation Steps

### 1. Install Zod for Schema Validation

```bash
cd frontend
pnpm add zod
```

### 2. Define Response Schemas

Create `frontend/src/api/schemas/plan-schemas.ts`:

```typescript
import { z } from 'zod';

/**
 * Plan response schema
 */
export const planSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  status: z.enum(['active', 'completed', 'archived']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  version: z.number().int().nonnegative(),
});

export type Plan = z.infer<typeof planSchema>;

/**
 * Epic response schema
 */
export const epicSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  title: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  order: z.number().int().nonnegative(),
  parentEpicId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Epic = z.infer<typeof epicSchema>;

/**
 * Work Item response schema
 */
export const workItemSchema = z.object({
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

export type WorkItem = z.infer<typeof workItemSchema>;

/**
 * Dependency response schema
 */
export const dependencySchema = z.object({
  fromId: z.string().uuid(),
  toId: z.string().uuid(),
});

export type Dependency = z.infer<typeof dependencySchema>;

/**
 * Standard error response schema
 */
export const errorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
  timestamp: z.string().datetime(),
  path: z.string(),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
```

### 3. Create Validated API Client

Create `frontend/src/api/validated-client.ts`:

```typescript
import axios, { type AxiosResponse } from 'axios';
import type { z } from 'zod';
import { env } from '../config/env';
import { logger } from '../lib/logger';

export const validatedClient = axios.create({
  baseURL: `${env.api.baseUrl}/v1`, // Explicit versioning
  timeout: 30000,
  headers: {
    'X-API-Version': '1', // Version negotiation header
  },
});

/**
 * Validated GET request
 */
export async function get<T>(
  url: string,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await validatedClient.get(url);
  return validateResponse(response, schema, url);
}

/**
 * Validated POST request
 */
export async function post<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await validatedClient.post(url, data);
  return validateResponse(response, schema, url);
}

/**
 * Validated PATCH request
 */
export async function patch<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await validatedClient.patch(url, data);
  return validateResponse(response, schema, url);
}

/**
 * Validated DELETE request
 */
export async function del<T>(
  url: string,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await validatedClient.delete(url);
  return validateResponse(response, schema, url);
}

/**
 * Validate response against schema
 */
function validateResponse<T>(
  response: AxiosResponse,
  schema: z.ZodSchema<T>,
  url: string
): T {
  const result = schema.safeParse(response.data);

  if (!result.success) {
    logger.error('API response validation failed', new Error('Schema mismatch'), {
      url,
      errors: result.error.errors,
      receivedData: response.data,
    });

    throw new Error(
      `API contract violation for ${url}: ${result.error.errors[0]?.message}`
    );
  }

  return result.data;
}

// Error interceptor for standardized error handling
validatedClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data) {
      // Try to parse as standard error response
      const errorResult = errorResponseSchema.safeParse(error.response.data);

      if (errorResult.success) {
        throw {
          ...error,
          standardError: errorResult.data,
        };
      }
    }

    throw error;
  }
);
```

### 4. Update API Hooks to Use Validated Client

Update `frontend/src/api/hooks/usePlans.ts`:

```typescript
import { useQuery } from '@tanstack/react-query';
import { get } from '../validated-client';
import { planSchema } from '../schemas/plan-schemas';
import { cacheKeys } from '../cache-keys';
import { z } from 'zod';

/**
 * Fetch all plans with response validation
 */
export function usePlans() {
  return useQuery({
    queryKey: cacheKeys.plans.all,
    queryFn: async () => {
      return get('/plans', z.array(planSchema));
    },
  });
}

/**
 * Fetch single plan with response validation
 */
export function usePlan(id: string) {
  return useQuery({
    queryKey: cacheKeys.plans.detail(id),
    queryFn: async () => {
      return get(`/plans/${id}`, planSchema);
    },
    enabled: !!id,
  });
}
```

### 5. Document API Versioning Strategy

Create `execution-plans/planning-ui/API-VERSIONING.md`:

```markdown
# API Versioning Strategy

## Versioning Scheme

Planning UI uses **URL-based versioning** with semantic versioning principles.

### Version Format

- **Pattern:** `/api/v{major}/`
- **Examples:** `/api/v1/plans`, `/api/v2/plans`

### Version Lifecycle

1. **v1 (Current):** Stable, supported, no breaking changes
2. **v2 (Future):** New version with breaking changes, released when needed
3. **v1 Deprecation:** v1 supported for 6 months after v2 release

## When to Create New Version

Create new major version (v2, v3) when:

- **Breaking Changes:** Response schema changes that break existing clients
- **Endpoint Removal:** Removing endpoints that clients depend on
- **Behavior Changes:** Changing core functionality in incompatible way

**Examples:**
- ✅ v2 needed: Renaming `status` field to `state`
- ✅ v2 needed: Removing `description` field from response
- ❌ v2 NOT needed: Adding new optional field `metadata`
- ❌ v2 NOT needed: Adding new endpoint `/plans/:id/unblocked-items`

## Backward Compatibility Rules

Within a major version (e.g., v1):

- ✅ **Safe Changes:**
  - Add new endpoints
  - Add new optional fields to responses
  - Add new optional query parameters
  - Make required fields optional
  - Add new enum values (for non-exhaustive enums)

- ❌ **Breaking Changes (require new version):**
  - Remove endpoints
  - Remove fields from responses
  - Rename fields
  - Change field types
  - Make optional fields required
  - Remove enum values

## Version Negotiation

Clients send `X-API-Version` header to request specific version:

```http
GET /api/v1/plans
X-API-Version: 1
```

Backend responds with supported version:

```http
HTTP/1.1 200 OK
X-API-Version: 1
```

If client requests unsupported version:

```http
HTTP/1.1 400 Bad Request
X-API-Version: 2
Content-Type: application/json

{
  "code": "UNSUPPORTED_API_VERSION",
  "message": "API version 3 is not supported. Current version: 2",
  "details": {
    "requestedVersion": 3,
    "supportedVersions": [1, 2]
  }
}
```

## Deprecation Policy

1. **Announce Deprecation:** Add deprecation notice to API docs
2. **Deprecation Period:** Support old version for 6 months
3. **Sunset Date:** Set sunset date in response headers
4. **Migration Guide:** Provide migration guide for v1 → v2
5. **Removal:** Remove old version after sunset date

**Deprecation Header Example:**

```http
HTTP/1.1 200 OK
Sunset: Sat, 31 Dec 2026 23:59:59 GMT
Link: <https://docs.example.com/api/v2/migration>; rel="alternate"
```

## Error Response Format

All error responses follow standardized format:

```json
{
  "code": "PLAN_NOT_FOUND",
  "message": "Plan with ID '123' not found",
  "details": {
    "planId": "123"
  },
  "timestamp": "2026-02-09T12:00:00Z",
  "path": "/api/v1/plans/123"
}
```

**Standard Error Codes:**
- `VALIDATION_ERROR` - Request validation failed (400)
- `UNAUTHORIZED` - Authentication required (401)
- `FORBIDDEN` - Insufficient permissions (403)
- `NOT_FOUND` - Resource not found (404)
- `CONFLICT` - Concurrency conflict (409)
- `INTERNAL_ERROR` - Server error (500)

## Response Validation

Frontend validates all API responses using Zod schemas:

```typescript
const plan = await get('/plans/123', planSchema);
// TypeScript knows 'plan' matches Plan type
// Runtime validation ensures server actually sent valid data
```

**Benefits:**
- Fail fast on schema mismatch (detect breaking changes immediately)
- Type safety (TypeScript types derived from Zod schemas)
- Self-documenting (schemas serve as contract documentation)
```

### 6. Create Integration Test for Contract Validation

Create `frontend/src/api/__tests__/contract-validation.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from '../validated-client';
import { planSchema } from '../schemas/plan-schemas';
import { validatedClient } from '../validated-client';

describe('API Contract Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates valid plan response', async () => {
    const validPlan = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Test Plan',
      description: 'Test Description',
      status: 'active',
      createdAt: '2026-02-09T12:00:00Z',
      updatedAt: '2026-02-09T12:00:00Z',
      version: 0,
    };

    vi.spyOn(validatedClient, 'get').mockResolvedValue({ data: validPlan });

    const plan = await get('/plans/123', planSchema);

    expect(plan).toEqual(validPlan);
  });

  it('throws on schema mismatch', async () => {
    const invalidPlan = {
      id: '123', // Invalid UUID
      title: 'Test Plan',
      status: 'active',
      // Missing required fields (createdAt, updatedAt, version)
    };

    vi.spyOn(validatedClient, 'get').mockResolvedValue({ data: invalidPlan });

    await expect(get('/plans/123', planSchema)).rejects.toThrow(
      'API contract violation'
    );
  });

  it('sends X-API-Version header', async () => {
    const mockGet = vi.spyOn(validatedClient, 'get').mockResolvedValue({
      data: { id: '123', /* ... */ },
    });

    await get('/plans/123', planSchema);

    expect(mockGet).toHaveBeenCalledWith('/plans/123');
    expect(validatedClient.defaults.headers['X-API-Version']).toBe('1');
  });
});
```

## Additional Notes

### Schema Evolution Strategy

**Adding Optional Fields:**
```typescript
// v1 schema
export const planSchema = z.object({
  id: z.string(),
  title: z.string(),
});

// v1.1 schema (backward compatible - add optional field)
export const planSchema = z.object({
  id: z.string(),
  title: z.string(),
  metadata: z.record(z.unknown()).optional(), // New optional field
});
```

**Breaking Change (requires v2):**
```typescript
// v1 schema
export const planSchema = z.object({
  status: z.enum(['active', 'completed']),
});

// v2 schema (breaking - renamed field)
export const planSchemaV2 = z.object({
  state: z.enum(['active', 'completed']), // Renamed 'status' to 'state'
});
```

### OpenAPI Spec Generation (Optional)

If needed, generate OpenAPI spec from Zod schemas:

```bash
pnpm add -D zod-to-openapi
```

### Alternative Versioning Strategies

- **Header-Based:** `Accept: application/vnd.api.v1+json`
- **Query Parameter:** `/plans?version=1`

**Recommendation:** Stick with URL-based (`/api/v1/`) for simplicity.

## Test Cases

### Valid Response Validation
1. Mock API response with valid plan
2. Call `get('/plans/123', planSchema)`
3. Verify plan returned without errors

### Invalid Response Validation
1. Mock API response with invalid plan (missing required field)
2. Call `get('/plans/123', planSchema)`
3. Verify error thrown with "API contract violation" message

### Version Negotiation Header
1. Make API request
2. Check request headers
3. Verify `X-API-Version: 1` header present

### Error Response Format
1. Mock API error response (404)
2. Trigger error
3. Verify error matches `errorResponseSchema`

## How It Contributes to the Overall Execution Plan

This task establishes **API stability** that prevents:
- **Breaking Changes:** Backend changes don't break frontend unexpectedly
- **Runtime Errors:** Schema validation catches API contract violations immediately
- **Type Mismatches:** TypeScript types match actual API responses
- **Silent Failures:** Fail fast on schema mismatch, not silently render broken UI

**Unblocks:**
- Phase 1: Foundation & Setup (Task 1.2: API Client uses versioned endpoints)
- All implementation phases (all API calls validated)
- Production deployments (frontend/backend versioning prevents outages)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Anti-Corruption Layer:** Response validation serves as anti-corruption layer between frontend and backend
- **Dependency Rule:** UI depends on schemas (interfaces), not raw API responses

### SOLID Principles
- **Single Responsibility Principle:** Schemas define contracts, validated client enforces contracts
- **Open/Closed Principle:** New endpoints can be added without modifying existing validation

### Clean Code
- **Fail Fast:** Schema validation fails immediately on mismatch, not during render
- **Self-Documenting:** Schemas serve as contract documentation
- **Type Safety:** Single source of truth (Zod schemas) for both runtime validation and TypeScript types
