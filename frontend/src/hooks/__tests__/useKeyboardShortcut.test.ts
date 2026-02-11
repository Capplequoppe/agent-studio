import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcut } from '../useKeyboardShortcut';

describe('useKeyboardShortcut', () => {
  it('calls callback when shortcut is pressed', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback, []),
    );

    // Simulate Ctrl+K
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('supports metaKey for Mac Command key', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'k', metaKey: true }, callback, []),
    );

    const event = new KeyboardEvent('keydown', {
      key: 'k',
      metaKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('supports either ctrlKey or metaKey when both specified (cross-platform)', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut(
        { key: 'k', ctrlKey: true, metaKey: true },
        callback,
        [],
      ),
    );

    // Ctrl+K should work (Windows/Linux)
    const ctrlEvent = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
    });
    document.dispatchEvent(ctrlEvent);

    expect(callback).toHaveBeenCalledTimes(1);

    // Cmd+K should work (Mac)
    const metaEvent = new KeyboardEvent('keydown', {
      key: 'k',
      metaKey: true,
    });
    document.dispatchEvent(metaEvent);

    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('does not call callback when wrong key is pressed', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback, []),
    );

    // Wrong key
    const event = new KeyboardEvent('keydown', {
      key: 'j',
      ctrlKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('does not call callback when modifier is missing', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback, []),
    );

    // No modifier
    const event = new KeyboardEvent('keydown', {
      key: 'k',
    });

    document.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('is case-insensitive for key matching', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'K', ctrlKey: true }, callback, []),
    );

    // Lowercase 'k'
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('supports shift modifier', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut(
        { key: 's', ctrlKey: true, shiftKey: true },
        callback,
        [],
      ),
    );

    // Ctrl+Shift+S
    const event = new KeyboardEvent('keydown', {
      key: 's',
      ctrlKey: true,
      shiftKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('supports alt modifier', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'a', altKey: true }, callback, []),
    );

    // Alt+A
    const event = new KeyboardEvent('keydown', {
      key: 'a',
      altKey: true,
    });

    document.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('prevents default behavior when shortcut is triggered', () => {
    const callback = vi.fn();

    renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback, []),
    );

    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
    });

    const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

    document.dispatchEvent(event);

    expect(preventDefaultSpy).toHaveBeenCalled();
    expect(callback).toHaveBeenCalled();
  });

  it('cleans up event listener on unmount', () => {
    const callback = vi.fn();
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

    const { unmount } = renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, callback, []),
    );

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'keydown',
      expect.any(Function),
    );

    removeEventListenerSpy.mockRestore();
  });

  it('updates callback when deps change', () => {
    const callback1 = vi.fn();
    const callback2 = vi.fn();
    let currentCallback = callback1;

    const { rerender } = renderHook(() =>
      useKeyboardShortcut({ key: 'k', ctrlKey: true }, currentCallback, [
        currentCallback,
      ]),
    );

    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
    });

    document.dispatchEvent(event);
    expect(callback1).toHaveBeenCalledTimes(1);
    expect(callback2).not.toHaveBeenCalled();

    // Update callback
    currentCallback = callback2;
    rerender();

    document.dispatchEvent(event);
    expect(callback1).toHaveBeenCalledTimes(1); // Still 1
    expect(callback2).toHaveBeenCalledTimes(1); // Now called
  });
});
