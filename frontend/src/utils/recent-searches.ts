/**
 * Utilities for managing recent search history in localStorage
 */

const STORAGE_KEY = 'planning-recent-searches';
const MAX_RECENT_SEARCHES = 5;

/**
 * Get recent searches from localStorage
 */
export function getRecentSearches(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    // Filter out non-string values and empty strings
    return parsed.filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length > 0,
    );
  } catch (error) {
    // If parsing fails, return empty array and clear corrupted data
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

/**
 * Add a search query to recent searches
 * @param query Search query to add
 */
export function addRecentSearch(query: string): void {
  const trimmedQuery = query.trim();
  if (!trimmedQuery) return;

  try {
    const recent = getRecentSearches();

    // Remove existing instance of this query (case-insensitive)
    const filtered = recent.filter(
      (item) => item.toLowerCase() !== trimmedQuery.toLowerCase(),
    );

    // Add to beginning of array
    const updated = [trimmedQuery, ...filtered].slice(0, MAX_RECENT_SEARCHES);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    // Fail silently if localStorage is unavailable
    console.warn('Failed to save recent search:', error);
  }
}

/**
 * Clear all recent searches
 */
export function clearRecentSearches(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to clear recent searches:', error);
  }
}
