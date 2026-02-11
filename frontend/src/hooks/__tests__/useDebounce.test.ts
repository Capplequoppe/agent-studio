import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDebounce } from '../useDebounce';

describe('useDebounce', () => {
  it('returns initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('initial', 300));

    expect(result.current).toBe('initial');
  });

  it('debounces value updates', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: 'initial', delay: 300 },
      },
    );

    expect(result.current).toBe('initial');

    // Update value
    rerender({ value: 'updated', delay: 300 });

    // Should still show old value immediately
    expect(result.current).toBe('initial');

    // After delay, should show new value
    await waitFor(
      () => {
        expect(result.current).toBe('updated');
      },
      { timeout: 400 },
    );
  });

  it('cancels previous timeout on rapid updates', async () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      {
        initialProps: { value: 'first' },
      },
    );

    // Rapid updates
    rerender({ value: 'second' });
    rerender({ value: 'third' });

    // Should still be showing first value
    expect(result.current).toBe('first');

    // After delay, should show only the last value (third)
    await waitFor(
      () => {
        expect(result.current).toBe('third');
      },
      { timeout: 400 },
    );

    // Should never have shown 'second'
    expect(result.current).not.toBe('second');
  });

  it('works with different delay values', async () => {
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebounce(value, delay),
      {
        initialProps: { value: 'initial', delay: 100 },
      },
    );

    rerender({ value: 'updated', delay: 100 });

    // Should update faster with shorter delay
    await waitFor(
      () => {
        expect(result.current).toBe('updated');
      },
      { timeout: 200 },
    );
  });

  it('works with non-string types', async () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      {
        initialProps: { value: 42 },
      },
    );

    expect(result.current).toBe(42);

    rerender({ value: 100 });

    await waitFor(
      () => {
        expect(result.current).toBe(100);
      },
      { timeout: 400 },
    );
  });

  it('cleans up timeout on unmount', () => {
    vi.useFakeTimers();

    const { unmount } = renderHook(() => useDebounce('test', 300));

    unmount();

    // Advance timers - should not cause errors
    vi.advanceTimersByTime(300);

    vi.useRealTimers();
  });
});
