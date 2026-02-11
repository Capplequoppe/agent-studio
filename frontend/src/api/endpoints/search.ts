import { api } from '../client';
import type { SearchResponseDto, SearchResults } from '../types/search';

/**
 * Search API endpoints
 */

/**
 * Search across plans, epics, and work items
 * @param query Search query string (min 2 characters)
 * @returns Grouped search results
 */
export async function search(query: string): Promise<SearchResults> {
  const { data } = await api.get<SearchResponseDto>('/plans/search', {
    params: { q: query },
  });

  // Transform DTO to domain model (no transformation needed for search results)
  return {
    plans: data.plans,
    epics: data.epics,
    workItems: data.workItems,
  };
}
