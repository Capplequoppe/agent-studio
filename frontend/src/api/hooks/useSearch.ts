import { useQuery } from '@tanstack/react-query';
import * as searchApi from '../endpoints/search';

/**
 * Search hook with automatic query triggering
 * @param query Search query string
 * @param options Query options
 */
export function useSearch(query: string, options?: { enabled?: boolean }) {
  const minQueryLength = 2;
  const shouldFetch =
    (options?.enabled ?? true) && query.length >= minQueryLength;

  return useQuery({
    queryKey: ['search', query],
    queryFn: () => searchApi.search(query),
    enabled: shouldFetch,
    staleTime: 5 * 60 * 1000, // 5 minutes - search results don't change frequently
    retry: 1, // Only retry once for search queries
  });
}
