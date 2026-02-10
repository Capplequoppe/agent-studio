import { useEffect, useState } from 'react';

/**
 * useMediaQuery Hook
 *
 * Detects if a media query matches and updates on window resize.
 * Useful for responsive design, breakpoint detection, and conditional rendering.
 *
 * Example usage:
 * ```typescript
 * const isMobile = useMediaQuery('(max-width: 767px)');
 * const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)');
 * const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
 * ```
 *
 * Features:
 * - SSR-safe (returns false on server, checks on mount)
 * - Automatically reacts to window resize events
 * - Cleans up event listeners on unmount
 * - Uses native window.matchMedia API
 *
 * Follows Clean Code:
 * - Single responsibility: media query detection
 * - Descriptive naming
 * - Clear usage examples
 *
 * Follows SOLID:
 * - SRP: Hook only handles media query matching
 * - OCP: Works with any valid media query string
 */
export function useMediaQuery(query: string): boolean {
  // Initialize state with current match status (SSR-safe)
  const [matches, setMatches] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia(query).matches;
    }
    return false;
  });

  useEffect(() => {
    // Create media query list
    const mediaQuery = window.matchMedia(query);

    // Update state when media query status changes
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);

    // Modern browsers support addEventListener
    mediaQuery.addEventListener('change', handler);

    // Cleanup listener on unmount
    return () => mediaQuery.removeEventListener('change', handler);
  }, [query]);

  return matches;
}
