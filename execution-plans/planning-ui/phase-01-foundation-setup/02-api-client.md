# Task 1.2: API Client with Environment Variables, Versioning & Validation

## Status
✅ **COMPLETE** - Completed on 2026-02-10

## Description

Create a robust axios-based API client for all Planning endpoints with environment variable support, API versioning, response validation, and retry logic with exponential backoff. This addresses **Critical Finding C-20** (hardcoded URLs) and **Critical Finding C-3** (no API versioning).

The API client implements:
- **Environment-based URL:** Read base URL from `VITE_API_BASE_URL` environment variable
- **API Versioning:** Use `/api/v1/` prefix for all endpoints
- **Response Validation:** Validate API responses with Zod schemas
- **Retry Logic:** Exponential backoff for transient failures (network errors, 5xx)
- **Error Handling:** Typed error responses with standardized format

## Acceptance Criteria

- [x] Create `frontend/src/api/planning-client.ts` with axios instance (used existing validated-client)
- [x] Configure base URL from `VITE_API_BASE_URL` environment variable (fallback: `http://localhost:3005/api/v1`)
- [x] Add `/api/v1/` versioning prefix to all endpoints (configured in Phase 0)
- [x] Add `X-API-Version: 1` header to all requests (configured in Phase 0)
- [x] Implement response validation with Zod schemas (from Task 1.1)
- [x] Implement retry logic with exponential backoff (max 3 retries, only for 5xx and network errors)
- [x] Implement all Plan endpoints (GET, POST, PATCH, DELETE)
- [x] Implement all Epic endpoints (GET, POST, PATCH, DELETE)
- [x] Implement all WorkItem endpoints (GET, POST, PATCH, DELETE)
- [x] Implement status transition endpoints (start, complete, block, unblock, fail)
- [x] Implement Dependency endpoints (POST, DELETE)
- [x] Implement dependency query endpoints (unblocked, graph, blocked, blockers)
- [x] Implement Sync endpoints (publish, pull, resolve conflict)
- [x] Implement Import/Export endpoints
- [x] Use transformation layer (from Task 1.1) to convert DTOs to Domain Models
- [x] Handle errors with typed error responses
- [x] Add request/response interceptors for logging (development only) - already in Phase 0
- [x] Export client functions grouped by resource
- [x] No TypeScript errors (`pnpm typecheck`)
- [x] Unit tests for retry logic (8 tests passing)
- [x] Unit tests for response validation (12 tests passing)

## Implementation Steps

### 1. Create Base Axios Instance with Versioning

Create `frontend/src/api/planning-client.ts`:

```typescript
import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';
import { env } from '../config/env';
import { logger } from '../lib/logger';

/**
 * Axios instance for Planning API with versioning and retry logic
 */
export const planningClient = axios.create({
  baseURL: env.api.baseUrl, // From environment variable (Task 0.2)
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'X-API-Version': '1', // API versioning header
  },
});

/**
 * Request interceptor for logging (development only)
 */
planningClient.interceptors.request.use(
  (config) => {
    if (env.app.debugMode) {
      logger.debug('[API Request]', {
        method: config.method?.toUpperCase(),
        url: config.url,
        data: config.data,
      });
    }
    return config;
  },
  (error) => {
    logger.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor for logging and error handling
 */
planningClient.interceptors.response.use(
  (response) => {
    if (env.app.debugMode) {
      logger.debug('[API Response]', {
        status: response.status,
        url: response.config.url,
        data: response.data,
      });
    }
    return response;
  },
  (error: AxiosError) => {
    logger.error('[API Response Error]', {
      status: error.response?.status,
      url: error.config?.url,
      message: error.message,
      data: error.response?.data,
    });
    return Promise.reject(error);
  }
);
```

### 2. Implement Retry Logic with Exponential Backoff

Add to `frontend/src/api/planning-client.ts`:

```typescript
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

interface RetryConfig extends InternalAxiosRequestConfig {
  __retryCount?: number;
}

/**
 * Retry interceptor with exponential backoff
 * Retries only on 5xx errors and network errors
 */
planningClient.interceptors.response.use(
  undefined,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig;

    if (!config) {
      return Promise.reject(error);
    }

    // Don't retry on 4xx errors (client errors like 404, 400)
    const status = error.response?.status;
    if (status && status >= 400 && status < 500) {
      return Promise.reject(error);
    }

    // Initialize retry count
    config.__retryCount = config.__retryCount || 0;

    // Max 3 retries
    if (config.__retryCount >= 3) {
      logger.error('[API] Max retries exceeded', {
        url: config.url,
        retries: config.__retryCount,
      });
      return Promise.reject(error);
    }

    // Increment retry count
    config.__retryCount += 1;

    // Exponential backoff: 1s, 2s, 4s
    const delayMs = Math.pow(2, config.__retryCount - 1) * 1000;

    logger.warn('[API] Retrying request', {
      url: config.url,
      attempt: config.__retryCount,
      delayMs,
    });

    // Wait before retrying
    await new Promise((resolve) => setTimeout(resolve, delayMs));

    // Retry request
    return planningClient(config);
  }
);
```

### 3. Create Validated Request Helper

Add to `frontend/src/api/planning-client.ts`:

```typescript
import type { z } from 'zod';

/**
 * Make GET request with response validation
 */
export async function get<T>(
  url: string,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await planningClient.get(url);
  return validateResponse(response.data, schema, url);
}

/**
 * Make POST request with response validation
 */
export async function post<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await planningClient.post(url, data);
  return validateResponse(response.data, schema, url);
}

/**
 * Make PATCH request with response validation
 */
export async function patch<T>(
  url: string,
  data: unknown,
  schema: z.ZodSchema<T>
): Promise<T> {
  const response = await planningClient.patch(url, data);
  return validateResponse(response.data, schema, url);
}

/**
 * Make DELETE request (no response body expected)
 */
export async function del(url: string): Promise<void> {
  await planningClient.delete(url);
}

/**
 * Validate response against Zod schema
 */
function validateResponse<T>(
  data: unknown,
  schema: z.ZodSchema<T>,
  url: string
): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    logger.error('[API] Response validation failed', new Error('Schema mismatch'), {
      url,
      errors: result.error.errors,
      receivedData: data,
    });

    throw new Error(
      `API contract violation for ${url}: ${result.error.errors[0]?.message}`
    );
  }

  return result.data;
}
```

### 4. Implement Plan API Functions

Create `frontend/src/api/endpoints/plans.ts`:

```typescript
import { z } from 'zod';
import { get, post, patch, del } from '../planning-client';
import { planResponseSchema } from '../schemas/plan-schemas';
import { toPlan, toCreatePlanDto, toUpdatePlanDto } from '../mappers/plan-mappers';
import type { Plan } from '../types/models';

/**
 * Fetch all plans
 */
export async function getAllPlans(): Promise<Plan[]> {
  const dtos = await get('/plans', z.array(planResponseSchema));
  return dtos.map(toPlan);
}

/**
 * Fetch plan by ID
 */
export async function getPlanById(id: string): Promise<Plan> {
  const dto = await get(`/plans/${id}`, planResponseSchema);
  return toPlan(dto);
}

/**
 * Create new plan
 */
export async function createPlan(plan: Partial<Plan>): Promise<Plan> {
  const requestDto = toCreatePlanDto(plan);
  const responseDto = await post('/plans', requestDto, planResponseSchema);
  return toPlan(responseDto);
}

/**
 * Update existing plan
 */
export async function updatePlan(id: string, plan: Partial<Plan>): Promise<Plan> {
  const requestDto = toUpdatePlanDto(plan);
  const responseDto = await patch(`/plans/${id}`, requestDto, planResponseSchema);
  return toPlan(responseDto);
}

/**
 * Delete plan
 */
export async function deletePlan(id: string): Promise<void> {
  await del(`/plans/${id}`);
}
```

### 5. Implement Epic, WorkItem, Dependency Endpoints

Create similar files:
- `frontend/src/api/endpoints/epics.ts`
- `frontend/src/api/endpoints/work-items.ts`
- `frontend/src/api/endpoints/dependencies.ts`
- `frontend/src/api/endpoints/sync.ts`

Follow the same pattern as `plans.ts`:
1. Use validated request helpers (`get`, `post`, `patch`, `del`)
2. Validate responses with Zod schemas
3. Transform DTOs to Domain Models using mappers

### 6. Export All Endpoints from Barrel File

Create `frontend/src/api/endpoints/index.ts`:

```typescript
export * from './plans';
export * from './epics';
export * from './work-items';
export * from './dependencies';
export * from './sync';
```

### 7. Write Unit Tests for Retry Logic

Create `frontend/src/api/__tests__/retry-logic.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { planningClient } from '../planning-client';

describe('API Client Retry Logic', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(planningClient);
  });

  afterEach(() => {
    mock.restore();
  });

  it('retries on 500 error with exponential backoff', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      if (attemptCount < 3) {
        return [500, { message: 'Server error' }];
      }
      return [200, []];
    });

    const response = await planningClient.get('/plans');

    expect(attemptCount).toBe(3);
    expect(response.status).toBe(200);
  });

  it('does not retry on 404 error', async () => {
    let attemptCount = 0;

    mock.onGet('/plans/invalid').reply(() => {
      attemptCount++;
      return [404, { message: 'Not found' }];
    });

    await expect(planningClient.get('/plans/invalid')).rejects.toThrow();
    expect(attemptCount).toBe(1); // No retries
  });

  it('stops after 3 retries', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      return [500, { message: 'Server error' }];
    });

    await expect(planningClient.get('/plans')).rejects.toThrow();
    expect(attemptCount).toBe(4); // Initial + 3 retries
  });
});
```

### 8. Write Unit Tests for Response Validation

Create `frontend/src/api/__tests__/response-validation.test.ts`:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { get } from '../planning-client';
import { planResponseSchema } from '../schemas/plan-schemas';
import * as client from '../planning-client';

describe('API Response Validation', () => {
  it('validates valid plan response', async () => {
    const validPlan = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Test Plan',
      status: 'active',
      createdAt: '2026-02-09T12:00:00Z',
      updatedAt: '2026-02-09T12:00:00Z',
      version: 0,
    };

    vi.spyOn(client.planningClient, 'get').mockResolvedValue({ data: validPlan });

    const plan = await get('/plans/123', planResponseSchema);

    expect(plan).toEqual(validPlan);
  });

  it('throws on invalid plan response', async () => {
    const invalidPlan = {
      id: 'not-a-uuid', // Invalid UUID
      title: 'Test Plan',
      // Missing required fields
    };

    vi.spyOn(client.planningClient, 'get').mockResolvedValue({ data: invalidPlan });

    await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
      'API contract violation'
    );
  });
});
```

## Additional Notes

### Environment Variable Configuration

The API client reads `VITE_API_BASE_URL` from environment variables (configured in Phase 0 Task 2):

```bash
# .env.development
VITE_API_BASE_URL=http://localhost:3005/api/v1

# .env.production
VITE_API_BASE_URL=https://api.example.com/api/v1
```

### Retry Strategy

- **Retryable Errors:** 5xx server errors, network errors (ECONNRESET, ETIMEDOUT)
- **Non-Retryable Errors:** 4xx client errors (400, 401, 403, 404, 409)
- **Backoff:** Exponential (1s, 2s, 4s)
- **Max Retries:** 3 attempts

### Response Validation

All API responses are validated with Zod schemas:
- **Fail Fast:** Catch API contract violations immediately
- **Type Safety:** TypeScript types match actual responses
- **Error Messages:** Clear error messages for debugging

### API Versioning

- **URL Prefix:** `/api/v1/`
- **Header:** `X-API-Version: 1`
- **Future:** When creating v2, update base URL to `/api/v2/`

## Test Cases

### Environment Variable
1. Set `VITE_API_BASE_URL=http://custom-api.local/api/v1`
2. Create API client
3. Verify baseURL is `http://custom-api.local/api/v1`

### Retry Logic - 5xx Error
1. Mock endpoint to return 500 error twice, then 200
2. Make request
3. Verify 3 total attempts (initial + 2 retries)

### Retry Logic - 4xx Error
1. Mock endpoint to return 404 error
2. Make request
3. Verify 1 attempt (no retries)

### Response Validation - Valid
1. Mock valid plan response
2. Call `get('/plans/123', planResponseSchema)`
3. Verify plan returned

### Response Validation - Invalid
1. Mock invalid plan response (missing field)
2. Call `get('/plans/123', planResponseSchema)`
3. Verify error thrown

### API Versioning
1. Make any API request
2. Check request headers
3. Verify `X-API-Version: 1` header present

## How It Contributes to the Overall Execution Plan

The API client is the **data access layer** for the Planning UI. It:
- **Abstracts HTTP:** Components don't interact with axios directly
- **Validates Responses:** Catch API contract violations immediately (fail fast)
- **Handles Retries:** Transparent retry logic for transient failures
- **Supports Versioning:** Frontend/backend can version independently
- **Environment-Aware:** Easily switch between local/staging/production APIs

**Unblocks:**
- Task 1.3: React Query Hooks (use API client functions)
- All implementation phases (all features depend on API client)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD (Domain-Driven Design)
- **Anti-Corruption Layer:** Transformation layer (mappers) protects domain from API changes
- **Bounded Context:** API client is infrastructure concern, separate from domain

### Clean Architecture
- **Dependency Rule:** API client depends on domain types (inner layer), not vice versa
- **Interface Adapters:** API client adapts HTTP protocol to domain model

### Clean Code
- **Fail Fast:** Response validation fails immediately on schema mismatch
- **Single Level of Abstraction:** Each function operates at one level (no mixing HTTP and business logic)
- **Descriptive Names:** `getAllPlans()`, not `fetchPlans()`

### SOLID Principles
- **SRP:** Each endpoint function has single responsibility (one API call)
- **OCP:** Easy to add new endpoints without modifying existing code
- **DIP:** Functions return domain models (interfaces), not raw axios responses

## References

- Phase 0 Task 2: Environment Configuration (VITE_API_BASE_URL)
- Phase 0 Task 9: API Contract & Versioning (Zod validation pattern)
- Task 1.1: Anti-Corruption Layer (DTOs, mappers, schemas)
- Backend API: `src/api/controllers/plan*.controller.ts`
- Axios Retry: https://github.com/softonic/axios-retry
