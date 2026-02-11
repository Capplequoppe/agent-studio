import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  type KeyboardShortcut,
  formatShortcut,
  useKeyboardShortcuts,
} from '../useKeyboardShortcuts';

describe('useKeyboardShortcuts', () => {
  it('calls handler when matching shortcut is pressed', () => {
    const handler = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'k',
        ctrlOrMeta: true,
        handler,
        description: 'Open search',
      },
    ];

    renderHook(() => useKeyboardShortcuts(shortcuts));

    // Simulate Ctrl+K
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not call handler when shortcut does not match', () => {
    const handler = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'k',
        ctrlOrMeta: true,
        handler,
        description: 'Open search',
      },
    ];

    renderHook(() => useKeyboardShortcuts(shortcuts));

    // Simulate 'k' without Ctrl
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      bubbles: true,
    });
    window.dispatchEvent(event);

    expect(handler).not.toHaveBeenCalled();
  });

  it('handles Escape key', () => {
    const handler = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'Escape',
        handler,
        description: 'Close modal',
      },
    ];

    renderHook(() => useKeyboardShortcuts(shortcuts));

    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
    });
    window.dispatchEvent(event);

    expect(handler).toHaveBeenCalledOnce();
  });

  it('handles multiple shortcuts', () => {
    const handler1 = vi.fn();
    const handler2 = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'k',
        ctrlOrMeta: true,
        handler: handler1,
        description: 'Open search',
      },
      {
        key: 'Escape',
        handler: handler2,
        description: 'Close modal',
      },
    ];

    renderHook(() => useKeyboardShortcuts(shortcuts));

    // Trigger first shortcut
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }),
    );
    expect(handler1).toHaveBeenCalledOnce();
    expect(handler2).not.toHaveBeenCalled();

    // Trigger second shortcut
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(handler1).toHaveBeenCalledOnce();
    expect(handler2).toHaveBeenCalledOnce();
  });

  it('handles Shift modifier', () => {
    const handler = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'K',
        ctrlOrMeta: true,
        shift: true,
        handler,
        description: 'Open command palette',
      },
    ];

    renderHook(() => useKeyboardShortcuts(shortcuts));

    // Simulate Ctrl+Shift+K
    const event = new KeyboardEvent('keydown', {
      key: 'K',
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    expect(handler).toHaveBeenCalledOnce();
  });

  it('cleans up event listener on unmount', () => {
    const handler = vi.fn();
    const shortcuts: KeyboardShortcut[] = [
      {
        key: 'k',
        ctrlOrMeta: true,
        handler,
        description: 'Open search',
      },
    ];

    const { unmount } = renderHook(() => useKeyboardShortcuts(shortcuts));

    unmount();

    // Try to trigger shortcut after unmount
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('formatShortcut', () => {
  it('formats Ctrl+K shortcut', () => {
    const shortcut: KeyboardShortcut = {
      key: 'k',
      ctrlOrMeta: true,
      handler: () => {},
      description: 'Open search',
    };

    // Note: Result depends on platform (Cmd on Mac, Ctrl on Windows/Linux)
    const formatted = formatShortcut(shortcut);
    expect(formatted).toMatch(/^(Cmd|Ctrl)\+K$/);
  });

  it('formats Escape key', () => {
    const shortcut: KeyboardShortcut = {
      key: 'Escape',
      handler: () => {},
      description: 'Close modal',
    };

    expect(formatShortcut(shortcut)).toBe('Esc');
  });

  it('formats Ctrl+Shift+K shortcut', () => {
    const shortcut: KeyboardShortcut = {
      key: 'k',
      ctrlOrMeta: true,
      shift: true,
      handler: () => {},
      description: 'Open command palette',
    };

    const formatted = formatShortcut(shortcut);
    expect(formatted).toMatch(/^(Cmd|Ctrl)\+Shift\+K$/);
  });

  it('formats Alt+Enter shortcut', () => {
    const shortcut: KeyboardShortcut = {
      key: 'Enter',
      alt: true,
      handler: () => {},
      description: 'Submit form',
    };

    expect(formatShortcut(shortcut)).toBe('Alt+ENTER');
  });
});
