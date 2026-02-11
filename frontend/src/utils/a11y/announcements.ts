/**
 * Screen reader announcement utilities
 *
 * Provides programmatic announcements for screen readers using ARIA live regions.
 *
 * Features:
 * - Polite announcements (don't interrupt current speech)
 * - Assertive announcements (interrupt current speech)
 * - Automatic cleanup after announcement
 * - Status announcements for async operations
 *
 * Usage:
 * ```tsx
 * // Polite announcement (default)
 * announce('Plan saved successfully');
 *
 * // Assertive announcement (for errors)
 * announce('Error: Unable to save plan', 'assertive');
 *
 * // Status announcements
 * announceStatus('Loading plans...');
 * announceStatus('Plans loaded');
 * ```
 *
 * Follows Clean Code:
 * - Clear, descriptive function names
 * - Single responsibility per function
 * - Side-effect isolation (DOM manipulation)
 */

let liveRegion: HTMLDivElement | null = null;

/**
 * Initialize ARIA live region for announcements
 * Called automatically on first announcement
 */
function ensureLiveRegion(): HTMLDivElement {
  if (liveRegion && document.body.contains(liveRegion)) {
    return liveRegion;
  }

  liveRegion = document.createElement('div');
  liveRegion.setAttribute('role', 'status');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.className = 'sr-only';

  // Screen reader only styles
  Object.assign(liveRegion.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: '0',
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: '0',
  });

  document.body.appendChild(liveRegion);
  return liveRegion;
}

/**
 * Announce message to screen readers
 *
 * @param message - Text to announce
 * @param priority - 'polite' (default) or 'assertive'
 */
export function announce(
  message: string,
  priority: 'polite' | 'assertive' = 'polite',
): void {
  const region = ensureLiveRegion();

  // Update aria-live attribute
  region.setAttribute('aria-live', priority);

  // Clear previous message
  region.textContent = '';

  // Use setTimeout to ensure screen reader picks up change
  setTimeout(() => {
    region.textContent = message;
  }, 100);

  // Clear message after 1 second to allow re-announcement of same message
  setTimeout(() => {
    region.textContent = '';
  }, 1000);
}

/**
 * Announce status change (polite)
 * Used for loading states, completion messages
 */
export function announceStatus(message: string): void {
  announce(message, 'polite');
}

/**
 * Announce error (assertive)
 * Interrupts current speech to alert user immediately
 */
export function announceError(message: string): void {
  announce(message, 'assertive');
}

/**
 * Announce success (polite)
 * Used for successful operations
 */
export function announceSuccess(message: string): void {
  announce(message, 'polite');
}

/**
 * Clean up live region
 * Called on app unmount (typically not needed)
 */
export function cleanup(): void {
  if (liveRegion && document.body.contains(liveRegion)) {
    document.body.removeChild(liveRegion);
    liveRegion = null;
  }
}
