import { useEffect } from 'react';

export interface KeyboardShortcutConfig {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Register a keyboard shortcut handler
 *
 * @param config Keyboard shortcut configuration
 * @param callback Function to call when shortcut is triggered
 * @param deps Dependency array (like useEffect)
 *
 * @example
 * // Register Cmd/Ctrl+K shortcut
 * useKeyboardShortcut(
 *   { key: 'k', ctrlKey: true, metaKey: true },
 *   () => setIsSearchOpen(true),
 *   []
 * );
 */
export function useKeyboardShortcut(
  config: KeyboardShortcutConfig,
  callback: () => void,
  deps: React.DependencyList = [],
) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key, ctrlKey, metaKey, shiftKey, altKey } = config;

      // When both ctrlKey and metaKey are specified, it means "either one" (for cross-platform support)
      // Otherwise, all modifiers must match exactly
      const ctrlOrMetaMatch =
        ctrlKey !== undefined && metaKey !== undefined
          ? event.ctrlKey === ctrlKey || event.metaKey === metaKey
          : (ctrlKey === undefined || event.ctrlKey === ctrlKey) &&
            (metaKey === undefined || event.metaKey === metaKey);

      const isModifierMatch =
        ctrlOrMetaMatch &&
        (shiftKey === undefined || event.shiftKey === shiftKey) &&
        (altKey === undefined || event.altKey === altKey);

      const isKeyMatch = event.key.toLowerCase() === key.toLowerCase();

      if (isKeyMatch && isModifierMatch) {
        event.preventDefault();
        callback();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [callback, config, ...deps]);
}
