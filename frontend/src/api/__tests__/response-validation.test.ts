import MockAdapter from 'axios-mock-adapter';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { planResponseSchema } from '../schemas/plan-schemas';
import { get, patch, post, validatedClient } from '../validated-client';

describe('API Response Validation', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(validatedClient);
  });

  afterEach(() => {
    mock.restore();
  });

  describe('Valid Responses', () => {
    it('validates valid plan response', async () => {
      const validPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, validPlan);

      const plan = await get('/plans/123', planResponseSchema);

      expect(plan).toEqual(validPlan);
    });

    it('validates plan with optional description', async () => {
      const validPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        description: 'Test description',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, validPlan);

      const plan = await get('/plans/123', planResponseSchema);

      expect(plan.description).toBe('Test description');
    });

    it('validates plan with all status values', async () => {
      const statuses = ['active', 'completed', 'archived'] as const;

      for (const status of statuses) {
        const validPlan = {
          id: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Test Plan',
          status,
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        };

        mock.onGet(`/plans/${status}`).reply(200, validPlan);

        const plan = await get(`/plans/${status}`, planResponseSchema);

        expect(plan.status).toBe(status);
      }
    });
  });

  describe('Invalid Responses', () => {
    it('throws on invalid UUID', async () => {
      const invalidPlan = {
        id: 'not-a-uuid', // Invalid UUID
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on missing required field', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        // Missing required 'title' field
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on invalid status enum', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'invalid-status', // Not in enum
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on invalid date format', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        createdAt: 'not-a-date', // Invalid date format
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on negative version number', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: -1, // Negative version not allowed
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on title exceeding max length', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'a'.repeat(101), // Exceeds max length of 100
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onGet('/plans/123').reply(200, invalidPlan);

      await expect(get('/plans/123', planResponseSchema)).rejects.toThrow(
        'API contract violation',
      );
    });
  });

  describe('HTTP Methods', () => {
    it('validates POST responses', async () => {
      const validPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'New Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      mock.onPost('/plans').reply(201, validPlan);

      const plan = await post(
        '/plans',
        { title: 'New Plan' },
        planResponseSchema,
      );

      expect(plan.title).toBe('New Plan');
    });

    it('validates PATCH responses', async () => {
      const validPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Updated Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 1,
      };

      mock.onPatch('/plans/123').reply(200, validPlan);

      const plan = await patch(
        '/plans/123',
        { title: 'Updated Plan' },
        planResponseSchema,
      );

      expect(plan.title).toBe('Updated Plan');
      expect(plan.version).toBe(1);
    });

    it('validates array responses', async () => {
      const validPlans = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Plan 1',
          status: 'active',
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          title: 'Plan 2',
          status: 'completed',
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        },
      ];

      mock.onGet('/plans').reply(200, validPlans);

      const arraySchema = planResponseSchema.array() as z.ZodSchema<
        typeof validPlans
      >;
      const plans = await get('/plans', arraySchema);

      expect(plans).toHaveLength(2);
      expect(plans[0]?.title).toBe('Plan 1');
      expect(plans[1]?.title).toBe('Plan 2');
    });
  });
});
