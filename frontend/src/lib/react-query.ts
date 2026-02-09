import { QueryClient } from '@tanstack/react-query';

/**
 * Global query client configuration
 *
 * Configured for optimal caching and UX:
 * - Data stays fresh for 5 minutes
 * - Cached for 30 minutes after becoming stale
 * - Automatically refetches on window focus and reconnect
 * - Retries failed requests (except 4xx errors)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Stale time: data remains fresh for 5 minutes
      staleTime: 5 * 60 * 1000,

      // Cache time: data kept in cache for 30 minutes after becoming stale
      gcTime: 30 * 60 * 1000,

      // Retry failed requests
      retry: (failureCount, error: unknown) => {
        // Don't retry on 4xx errors (client errors)
        const status = (error as { response?: { status?: number } })?.response
          ?.status;
        if (status && status >= 400 && status < 500) {
          return false;
        }
        return failureCount < 3;
      },

      // Refetch on window focus (detect stale data when user returns to tab)
      refetchOnWindowFocus: true,

      // Refetch on reconnect (sync after network interruption)
      refetchOnReconnect: true,
    },

    mutations: {
      // Retry mutations once on network errors
      retry: 1,
    },
  },
});
