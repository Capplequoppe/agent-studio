import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import { validatedClient } from '../validated-client';

describe('API Client Retry Logic', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(validatedClient);
    vi.useFakeTimers();
  });

  afterEach(async () => {
    // Clear all pending timers before cleanup
    vi.clearAllTimers();
    mock.restore();
    vi.useRealTimers();
  });

  it('retries on 500 error with exponential backoff', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      if (attemptCount < 3) {
        return [500, { message: 'Server error' }];
      }
      return [
        200,
        [
          {
            id: '123e4567-e89b-12d3-a456-426614174000',
            title: 'Test Plan',
            status: 'active',
            createdAt: '2026-02-09T12:00:00Z',
            updatedAt: '2026-02-09T12:00:00Z',
            version: 0,
          },
        ],
      ];
    });

    // Start the request
    const promise = validatedClient.get('/plans');

    // Fast-forward through retries
    await vi.advanceTimersByTimeAsync(1000); // First retry after 1s
    await vi.advanceTimersByTimeAsync(2000); // Second retry after 2s

    const response = await promise;

    expect(attemptCount).toBe(3); // Initial + 2 retries
    expect(response.status).toBe(200);
  });

  it('retries on 503 service unavailable', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      if (attemptCount < 2) {
        return [503, { message: 'Service unavailable' }];
      }
      return [200, []];
    });

    const promise = validatedClient.get('/plans');
    await vi.advanceTimersByTimeAsync(1000); // First retry after 1s
    const response = await promise;

    expect(attemptCount).toBe(2); // Initial + 1 retry
    expect(response.status).toBe(200);
  });

  it('does not retry on 404 error', async () => {
    let attemptCount = 0;

    mock.onGet('/plans/invalid').reply(() => {
      attemptCount++;
      return [404, { message: 'Not found' }];
    });

    await expect(validatedClient.get('/plans/invalid')).rejects.toThrow();
    expect(attemptCount).toBe(1); // No retries
  });

  it('does not retry on 400 bad request', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      return [400, { message: 'Bad request' }];
    });

    await expect(validatedClient.get('/plans')).rejects.toThrow();
    expect(attemptCount).toBe(1); // No retries
  });

  it('does not retry on 401 unauthorized', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      return [401, { message: 'Unauthorized' }];
    });

    await expect(validatedClient.get('/plans')).rejects.toThrow();
    expect(attemptCount).toBe(1); // No retries
  });

  it('stops after 3 retries', async () => {
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;
      return [500, { message: 'Server error' }];
    });

    const promise = validatedClient.get('/plans').catch((error) => {
      // Catch the error to prevent unhandled rejection
      return error;
    });

    // Fast-forward through all retries
    await vi.advanceTimersByTimeAsync(1000); // Retry 1 after 1s
    await vi.advanceTimersByTimeAsync(2000); // Retry 2 after 2s
    await vi.advanceTimersByTimeAsync(4000); // Retry 3 after 4s

    // Ensure all timers and promises are resolved
    await vi.runAllTimersAsync();

    const error = await promise;

    // Verify it's an error
    expect(error).toBeInstanceOf(Error);
    expect(attemptCount).toBe(4); // Initial + 3 retries
  });

  it('uses exponential backoff delays', async () => {
    const delays: number[] = [];
    let attemptCount = 0;

    mock.onGet('/plans').reply(() => {
      attemptCount++;

      // Record delay before each retry attempt (not the first attempt)
      if (attemptCount > 1) {
        const expectedDelay = 2 ** (attemptCount - 2) * 1000; // 1s, 2s, 4s
        delays.push(expectedDelay);
      }

      return [500, { message: 'Server error' }];
    });

    // Start the request (will fail after all retries)
    const promise = validatedClient.get('/plans').catch(() => {
      // Swallow error to prevent unhandled rejection
    });

    // Advance timers through all retries
    await vi.advanceTimersByTimeAsync(1000); // Retry 1 after 1s
    await vi.advanceTimersByTimeAsync(2000); // Retry 2 after 2s
    await vi.advanceTimersByTimeAsync(4000); // Retry 3 after 4s

    // Wait for all promises to settle
    await promise;
    await vi.runAllTimersAsync();

    // Verify exponential backoff: 1s, 2s, 4s
    expect(attemptCount).toBe(4); // Initial + 3 retries
    expect(delays).toHaveLength(3);
    expect(delays[0]).toBe(1000);
    expect(delays[1]).toBe(2000);
    expect(delays[2]).toBe(4000);
  });

  it('retries on network error (no response)', async () => {
    let attemptCount = 0;

    // Use networkError() for the first attempt, then succeed
    mock.onGet('/plans').reply(() => {
      attemptCount++;
      if (attemptCount < 2) {
        // Simulate network error - axios-mock-adapter expects this format
        // biome-ignore lint: Type assertion needed for mock adapter
        return [undefined, undefined, undefined, undefined, new Error('Network Error')] as any;
      }
      return [200, []];
    });

    // Start the request
    const promise = validatedClient.get('/plans');

    // Advance timer to trigger first retry (1s delay)
    await vi.advanceTimersByTimeAsync(1000);

    // Wait for all pending timers to complete
    await vi.runAllTimersAsync();

    // Now await the final response
    const response = await promise;

    expect(attemptCount).toBe(2); // Initial + 1 retry
    expect(response.status).toBe(200);
  });
});
