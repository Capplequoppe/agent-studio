/**
 * useFilterParams Hook
 *
 * Manages filter state persistence in URL query parameters.
 * Enables shareable links, browser history navigation, and filter restoration.
 *
 * Follows Clean Architecture:
 * - URL handling isolated in this hook
 * - Components depend on filter abstraction, not URL details
 * - Router is treated as infrastructure concern
 *
 * Follows SOLID principles:
 * - SRP: Only manages URL synchronization for filters
 * - OCP: Easy to add new filter params without changing sync logic
 * - DIP: Components depend on filter interface, not URLSearchParams
 */

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { WorkItemFilters } from '../utils/filter-encoding';
import { decodeFilters, encodeFilters } from '../utils/filter-encoding';

export interface UseFilterParamsResult {
  /** Current filters decoded from URL */
  filters: WorkItemFilters;

  /** Update filters and sync to URL */
  updateFilters: (newFilters: WorkItemFilters) => void;

  /** Clear all filters from URL */
  clearFilters: () => void;

  /** Check if any filters are active */
  hasActiveFilters: boolean;
}

/**
 * Custom hook for managing filter state in URL query parameters
 *
 * @returns Filter state and update functions
 *
 * @example
 * function WorkItemsPage() {
 *   const { filters, updateFilters, clearFilters, hasActiveFilters } = useFilterParams();
 *
 *   return (
 *     <div>
 *       <WorkItemFilters
 *         filters={filters}
 *         onApplyFilters={updateFilters}
 *         onClearFilters={clearFilters}
 *       />
 *       {hasActiveFilters && <ActiveFilterBadge />}
 *       <WorkItemList filters={filters} />
 *     </div>
 *   );
 * }
 */
export function useFilterParams(): UseFilterParamsResult {
  const [searchParams, setSearchParams] = useSearchParams();

  // Decode filters from URL (memoized to prevent unnecessary re-renders)
  const filters = useMemo<WorkItemFilters>(() => {
    return decodeFilters(searchParams);
  }, [searchParams]);

  // Check if any filters are active
  const hasActiveFilters = useMemo(() => {
    return (
      filters.statuses.length > 0 ||
      filters.priorities.length > 0 ||
      filters.epicId !== null ||
      filters.showOnlyBlocked
    );
  }, [filters]);

  /**
   * Update filters and sync to URL
   *
   * Uses replace: true to avoid polluting browser history with every filter change.
   * Only the final filter state is kept in history.
   */
  const updateFilters = useCallback(
    (newFilters: WorkItemFilters) => {
      const params = encodeFilters(newFilters);
      setSearchParams(params, { replace: true });
    },
    [setSearchParams],
  );

  /**
   * Clear all filters from URL
   *
   * Removes all query parameters, resulting in a clean URL.
   */
  const clearFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  return {
    filters,
    updateFilters,
    clearFilters,
    hasActiveFilters,
  };
}
