import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useOnlineStatus } from './useOnlineStatus';

describe('useOnlineStatus', () => {
  let onlineListeners: Array<() => void>;
  let offlineListeners: Array<() => void>;
  let mockNavigatorOnLine: boolean;

  beforeEach(() => {
    // Reset listeners
    onlineListeners = [];
    offlineListeners = [];
    mockNavigatorOnLine = true;

    // Mock navigator.onLine
    Object.defineProperty(navigator, 'onLine', {
      get: () => mockNavigatorOnLine,
      configurable: true,
    });

    // Mock window.addEventListener and removeEventListener
    window.addEventListener = vi.fn((event: string, handler: unknown) => {
      if (event === 'online') {
        onlineListeners.push(handler as () => void);
      } else if (event === 'offline') {
        offlineListeners.push(handler as () => void);
      }
    }) as unknown as typeof window.addEventListener;

    window.removeEventListener = vi.fn((event: string, handler: unknown) => {
      if (event === 'online') {
        onlineListeners = onlineListeners.filter((h) => h !== handler);
      } else if (event === 'offline') {
        offlineListeners = offlineListeners.filter((h) => h !== handler);
      }
    }) as unknown as typeof window.removeEventListener;
  });

  it('returns true initially when online', () => {
    mockNavigatorOnLine = true;

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('returns false initially when offline', () => {
    mockNavigatorOnLine = false;

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(false);
  });

  it('registers online and offline event listeners on mount', () => {
    renderHook(() => useOnlineStatus());

    expect(window.addEventListener).toHaveBeenCalledWith(
      'online',
      expect.any(Function),
    );
    expect(window.addEventListener).toHaveBeenCalledWith(
      'offline',
      expect.any(Function),
    );
  });

  it('removes event listeners on unmount', () => {
    const { unmount } = renderHook(() => useOnlineStatus());

    const onlineHandler = onlineListeners[0];
    const offlineHandler = offlineListeners[0];

    unmount();

    expect(window.removeEventListener).toHaveBeenCalledWith(
      'online',
      onlineHandler,
    );
    expect(window.removeEventListener).toHaveBeenCalledWith(
      'offline',
      offlineHandler,
    );
  });

  it('updates to false when going offline', () => {
    mockNavigatorOnLine = true;

    const { result } = renderHook(() => useOnlineStatus());

    // Initial state
    expect(result.current).toBe(true);

    // Simulate offline event
    act(() => {
      for (const handler of offlineListeners) {
        handler();
      }
    });

    expect(result.current).toBe(false);
  });

  it('updates to true when going online', () => {
    mockNavigatorOnLine = false;

    const { result } = renderHook(() => useOnlineStatus());

    // Initial state
    expect(result.current).toBe(false);

    // Simulate online event
    act(() => {
      for (const handler of onlineListeners) {
        handler();
      }
    });

    expect(result.current).toBe(true);
  });

  it('handles multiple offline/online transitions', () => {
    mockNavigatorOnLine = true;

    const { result } = renderHook(() => useOnlineStatus());

    // Online initially
    expect(result.current).toBe(true);

    // Go offline
    act(() => {
      for (const handler of offlineListeners) {
        handler();
      }
    });
    expect(result.current).toBe(false);

    // Go online
    act(() => {
      for (const handler of onlineListeners) {
        handler();
      }
    });
    expect(result.current).toBe(true);

    // Go offline again
    act(() => {
      for (const handler of offlineListeners) {
        handler();
      }
    });
    expect(result.current).toBe(false);
  });

  it('uses initial navigator.onLine value', () => {
    // Set offline initially
    mockNavigatorOnLine = false;

    const { result } = renderHook(() => useOnlineStatus());

    // Should use the initial offline value
    expect(result.current).toBe(false);
  });
});
