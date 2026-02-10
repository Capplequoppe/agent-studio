import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  let mockMediaQueryList: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    // Mock window.matchMedia
    mockMediaQueryList = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    window.matchMedia = vi.fn().mockReturnValue(mockMediaQueryList);
  });

  it('returns false initially when media query does not match', () => {
    mockMediaQueryList.matches = false;

    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'));

    expect(result.current).toBe(false);
  });

  it('returns true initially when media query matches', () => {
    mockMediaQueryList.matches = true;

    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'));

    expect(result.current).toBe(true);
  });

  it('registers event listener on mount', () => {
    renderHook(() => useMediaQuery('(max-width: 767px)'));

    expect(mockMediaQueryList.addEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function),
    );
  });

  it('removes event listener on unmount', () => {
    const { unmount } = renderHook(() => useMediaQuery('(max-width: 767px)'));

    unmount();

    expect(mockMediaQueryList.removeEventListener).toHaveBeenCalledWith(
      'change',
      expect.any(Function),
    );
  });

  it('updates when media query changes', () => {
    const { result, rerender } = renderHook(() =>
      useMediaQuery('(max-width: 767px)'),
    );

    // Initial state
    expect(result.current).toBe(false);

    // Simulate media query change
    const eventHandler = mockMediaQueryList.addEventListener.mock
      .calls[0]?.[1] as (event: MediaQueryListEvent) => void;
    eventHandler({ matches: true } as MediaQueryListEvent);

    rerender();

    expect(result.current).toBe(true);
  });

  it('handles different media query strings', () => {
    const queries = [
      '(max-width: 767px)',
      '(min-width: 768px) and (max-width: 1023px)',
      '(prefers-reduced-motion: reduce)',
    ];

    for (const query of queries) {
      window.matchMedia = vi.fn().mockReturnValue(mockMediaQueryList);
      renderHook(() => useMediaQuery(query));
      expect(window.matchMedia).toHaveBeenCalledWith(query);
    }
  });

  it('uses initial matches value from matchMedia', () => {
    // Set initial matches to true
    mockMediaQueryList.matches = true;

    const { result } = renderHook(() => useMediaQuery('(max-width: 767px)'));

    // Should use the initial matches value
    expect(result.current).toBe(true);
  });
});
