import { useEffect, useState } from 'react';

/**
 * useOnlineStatus Hook
 *
 * Detects network connectivity status and updates when online/offline events occur.
 * Useful for showing offline banners, disabling features, or queuing requests.
 *
 * Example usage:
 * ```typescript
 * const isOnline = useOnlineStatus();
 * if (!isOnline) {
 *   return <OfflineBanner />;
 * }
 * ```
 *
 * Features:
 * - SSR-safe (returns true on server, checks on mount)
 * - Automatically reacts to online/offline events
 * - Cleans up event listeners on unmount
 * - Uses native navigator.onLine API
 *
 * Follows Clean Code:
 * - Single responsibility: network status detection
 * - Descriptive naming
 * - Clear usage examples
 *
 * Follows SOLID:
 * - SRP: Hook only handles online/offline detection
 * - OCP: Simple boolean return value works with any UI pattern
 */
export function useOnlineStatus(): boolean {
  // Initialize state with current online status (SSR-safe)
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof window !== 'undefined') {
      return navigator.onLine;
    }
    return true; // Assume online on server
  });

  useEffect(() => {
    // Update state when online/offline events fire
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup listeners on unmount
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
