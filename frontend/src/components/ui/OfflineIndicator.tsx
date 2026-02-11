import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

/**
 * OfflineIndicator Component
 *
 * Banner that appears at the top of the page when the user goes offline.
 * Automatically hides when connection is restored.
 *
 * Pattern: Status notification banner
 * - Full-width banner with warning colors
 * - Smooth slide-down animation
 * - Accessible with ARIA live region
 * - Auto-hide on reconnection
 *
 * Usage:
 * ```tsx
 * <OfflineIndicator />
 * ```
 *
 * Features:
 * - Detects network status via useOnlineStatus hook
 * - Yellow warning color scheme (bg-yellow-50, border-yellow-200, text-yellow-800)
 * - WifiOff icon for visual indicator
 * - ARIA live region for screen reader announcements
 * - 300ms slide-down animation
 * - Full-width, fixed positioning
 *
 * Accessibility:
 * - Uses <output> element with aria-live="polite"
 * - Icon has aria-hidden="true"
 * - Clear, concise message
 * - Automatic announcement to screen readers
 *
 * Follows Clean Code:
 * - Single responsibility: offline status notification
 * - Declarative rendering
 * - Self-contained (uses useOnlineStatus hook)
 *
 * Follows SOLID:
 * - SRP: Only handles offline indicator display
 * - DIP: Depends on useOnlineStatus abstraction
 */
export function OfflineIndicator(): JSX.Element | null {
  const isOnline = useOnlineStatus();

  // Don't render anything if online
  if (isOnline) {
    return null;
  }

  return (
    <output
      aria-live="polite"
      className="w-full bg-yellow-50 border-b border-yellow-200 px-4 py-3 z-40 animate-slide-down"
    >
      <div className="flex items-center justify-center gap-2 text-yellow-800">
        <WifiOff className="w-5 h-5" aria-hidden="true" />
        <span className="text-sm font-medium">
          You're offline. Some features may not work.
        </span>
      </div>
    </output>
  );
}
