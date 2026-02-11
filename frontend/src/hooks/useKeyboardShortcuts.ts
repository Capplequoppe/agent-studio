import { useEffect } from 'react';

/**
 * Keyboard shortcut definition
 */
export interface KeyboardShortcut {
  key: string;
  ctrlOrMeta?: boolean;
  shift?: boolean;
  alt?: boolean;
  handler: () => void;
  description: string;
}

/**
 * Keyboard shortcuts hook
 *
 * Supports:
 * - Cmd/Ctrl modifier (cross-platform)
 * - Shift modifier
 * - Alt modifier
 * - Automatic documentation generation
 *
 * Usage:
 * ```tsx
 * function SearchBar() {
 *   const { shortcuts } = useKeyboardShortcuts([
 *     {
 *       key: 'k',
 *       ctrlOrMeta: true,
 *       handler: () => openSearch(),
 *       description: 'Open search',
 *     },
 *     {
 *       key: 'Escape',
 *       handler: () => closeModal(),
 *       description: 'Close modal',
 *     },
 *   ]);
 * }
 * ```
 *
 * Follows Clean Code:
 * - Declarative API (shortcuts as data)
 * - Cross-platform (Cmd on Mac, Ctrl on Windows/Linux)
 * - Self-documenting (descriptions included)
 */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        // Check if modifiers match
        const ctrlOrMetaMatch = shortcut.ctrlOrMeta
          ? e.ctrlKey || e.metaKey
          : !e.ctrlKey && !e.metaKey;

        const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
        const altMatch = shortcut.alt ? e.altKey : !e.altKey;

        // Check if key matches
        const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase();

        if (ctrlOrMetaMatch && shiftMatch && altMatch && keyMatch) {
          e.preventDefault();
          shortcut.handler();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);

  return { shortcuts };
}

/**
 * Format keyboard shortcut for display
 *
 * Examples:
 * - { key: 'k', ctrlOrMeta: true } → "Cmd+K" (Mac) or "Ctrl+K" (Windows)
 * - { key: 'Escape' } → "Esc"
 */
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];

  if (shortcut.ctrlOrMeta) {
    // Detect platform
    const isMac = navigator.platform.toUpperCase().includes('MAC');
    parts.push(isMac ? 'Cmd' : 'Ctrl');
  }

  if (shortcut.shift) {
    parts.push('Shift');
  }

  if (shortcut.alt) {
    parts.push('Alt');
  }

  // Format key name
  const keyName =
    shortcut.key === 'Escape' ? 'Esc' : shortcut.key.toUpperCase();
  parts.push(keyName);

  return parts.join('+');
}
