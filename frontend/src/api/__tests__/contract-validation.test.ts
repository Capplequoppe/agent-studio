import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import { get, post, patch, del } from '../validated-client';
import { planSchema, errorResponseSchema } from '../schemas/plan-schemas';
import { validatedClient } from '../validated-client';
import type { AxiosResponse } from 'axios';

describe('API Contract Validation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Schema Validation', () => {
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

      vi.spyOn(validatedClient, 'get').mockResolvedValue({
        data: validPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      const plan = await get('/plans/123', planSchema);

      expect(plan).toEqual(validPlan);
    });

    it('throws on schema mismatch - invalid UUID', async () => {
      const invalidPlan = {
        id: '123', // Invalid UUID format
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      vi.spyOn(validatedClient, 'get').mockResolvedValue({
        data: invalidPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      await expect(get('/plans/123', planSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on schema mismatch - missing required fields', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        // Missing createdAt, updatedAt, version
      };

      vi.spyOn(validatedClient, 'get').mockResolvedValue({
        data: invalidPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      await expect(get('/plans/123', planSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('throws on schema mismatch - invalid enum value', async () => {
      const invalidPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'invalid_status', // Invalid enum value
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      vi.spyOn(validatedClient, 'get').mockResolvedValue({
        data: invalidPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      await expect(get('/plans/123', planSchema)).rejects.toThrow(
        'API contract violation',
      );
    });

    it('accepts optional fields as undefined', async () => {
      const validPlan = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
        // description is optional and omitted
      };

      vi.spyOn(validatedClient, 'get').mockResolvedValue({
        data: validPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      const plan = await get('/plans/123', planSchema);

      expect(plan).toEqual(validPlan);
      expect(plan.description).toBeUndefined();
    });
  });

  describe('HTTP Methods', () => {
    const validPlan = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Test Plan',
      status: 'active',
      createdAt: '2026-02-09T12:00:00Z',
      updatedAt: '2026-02-09T12:00:00Z',
      version: 0,
    };

    it('validates POST responses', async () => {
      vi.spyOn(validatedClient, 'post').mockResolvedValue({
        data: validPlan,
        status: 201,
        statusText: 'Created',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      const plan = await post(
        '/plans',
        { title: 'Test Plan', status: 'active' },
        planSchema,
      );

      expect(plan).toEqual(validPlan);
    });

    it('validates PATCH responses', async () => {
      vi.spyOn(validatedClient, 'patch').mockResolvedValue({
        data: validPlan,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      const plan = await patch(
        '/plans/123',
        { title: 'Updated Plan' },
        planSchema,
      );

      expect(plan).toEqual(validPlan);
    });

    it('validates DELETE responses', async () => {
      const deleteResponse = { success: true };
      const deleteSchema = z.object({ success: z.boolean() });

      vi.spyOn(validatedClient, 'delete').mockResolvedValue({
        data: deleteResponse,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as never,
      } as AxiosResponse);

      const result = await del('/plans/123', deleteSchema);

      expect(result).toEqual(deleteResponse);
    });
  });

  describe('Version Negotiation', () => {
    it('sends X-API-Version header', () => {
      expect(validatedClient.defaults.headers['X-API-Version']).toBe('1');
    });

    it('configures timeout', () => {
      expect(validatedClient.defaults.timeout).toBe(30000);
    });
  });

  describe('Error Handling', () => {
    it('validates standard error response schema', () => {
      const standardError = {
        code: 'PLAN_NOT_FOUND',
        message: 'Plan not found',
        timestamp: '2026-02-09T12:00:00Z',
        path: '/api/v1/plans/123',
      };

      const result = errorResponseSchema.safeParse(standardError);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(standardError);
      }
    });

    it('rejects invalid error response schema', () => {
      const invalidError = {
        code: 'PLAN_NOT_FOUND',
        // Missing required fields
      };

      const result = errorResponseSchema.safeParse(invalidError);
      expect(result.success).toBe(false);
    });

    it('passes through errors that do not match standard format', async () => {
      const nonStandardError = {
        response: {
          status: 500,
          data: { message: 'Internal Server Error' },
        },
        config: {
          url: '/plans/123',
          method: 'get',
        },
      };

      vi.spyOn(validatedClient, 'get').mockRejectedValue(nonStandardError);

      try {
        await get('/plans/123', planSchema);
        expect.fail('Should have thrown error');
      } catch (error) {
        expect(error).toEqual(nonStandardError);
      }
    });
  });
});
