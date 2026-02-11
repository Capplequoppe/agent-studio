import { useEffect, useState } from 'react';

/**
 * Debounce a value with a delay
 * Useful for delaying API calls during user typing
 *
 * @param value Value to debounce
 * @param delay Delay in milliseconds
 * @returns Debounced value
 *
 * @example
 * const [searchQuery, setSearchQuery] = useState('');
 * const debouncedQuery = useDebounce(searchQuery, 300);
 *
 * // Use debouncedQuery in React Query
 * useQuery(['search', debouncedQuery], () => api.search(debouncedQuery));
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
