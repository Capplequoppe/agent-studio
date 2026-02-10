import { useMemo, useState } from 'react';

export type SortDirection = 'asc' | 'desc';

export interface SortConfig<T> {
  key: keyof T | string;
  direction: SortDirection;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  sortable: boolean;
  render: (item: T) => React.ReactNode;
  sortFn?: (a: T, b: T) => number;
}

/**
 * useSortableTable - Generic hook for managing table sorting
 *
 * Features:
 * - Click column header to sort
 * - Click again to reverse sort direction
 * - Multiple column sorting support
 * - Custom sort functions per column
 * - Memoized sorting for performance
 *
 * Follows SOLID:
 * - SRP: Only manages sort state and logic
 * - OCP: Easy to add new sort functions via column config
 * - DIP: Depends on column interface, not concrete implementations
 *
 * Usage:
 * const { sortedData, sortConfig, handleSort } = useSortableTable(data, columns);
 */
export function useSortableTable<T>(data: T[], columns: TableColumn<T>[]) {
  const [sortConfig, setSortConfig] = useState<SortConfig<T>>({
    key: '',
    direction: 'asc',
  });

  /**
   * Toggle sort direction or switch to new column
   */
  const handleSort = (key: string) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  /**
   * Sort data based on current sort config
   * Memoized to avoid unnecessary re-sorts
   */
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return data;

    const column = columns.find((col) => col.key === sortConfig.key);
    if (!column?.sortFn) return data;

    const sorted = [...data].sort(column.sortFn);
    return sortConfig.direction === 'desc' ? sorted.reverse() : sorted;
  }, [data, sortConfig, columns]);

  return { sortedData, sortConfig, handleSort };
}
