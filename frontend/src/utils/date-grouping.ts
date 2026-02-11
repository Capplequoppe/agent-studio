import { isSameDay, startOfDay, subDays } from 'date-fns';

/**
 * Date group labels for activity timeline
 */
export type DateGroup = 'Today' | 'Yesterday' | 'This Week' | 'Earlier';

/**
 * Group items by date buckets
 *
 * Rules:
 * - Today: Same calendar day as now
 * - Yesterday: Previous calendar day
 * - This Week: 2-7 days ago
 * - Earlier: 8+ days ago
 *
 * Follows Clean Code:
 * - Clear function name
 * - Single responsibility (date grouping)
 * - No side effects
 *
 * @param items Array of items with timestamp property
 * @param getTimestamp Function to extract timestamp from item
 * @returns Object with date groups as keys, items as values (empty groups removed)
 */
export function groupByDate<T>(
  items: T[],
  getTimestamp: (item: T) => Date,
): Record<DateGroup, T[]> {
  const now = new Date();
  const today = startOfDay(now);
  const yesterday = startOfDay(subDays(now, 1));
  const weekAgo = startOfDay(subDays(now, 7));

  const groups: Record<DateGroup, T[]> = {
    Today: [],
    Yesterday: [],
    'This Week': [],
    Earlier: [],
  };

  for (const item of items) {
    const timestamp = getTimestamp(item);
    const itemDate = startOfDay(timestamp);

    if (isSameDay(itemDate, today)) {
      groups.Today.push(item);
    } else if (isSameDay(itemDate, yesterday)) {
      groups.Yesterday.push(item);
    } else if (itemDate >= weekAgo) {
      groups['This Week'].push(item);
    } else {
      groups.Earlier.push(item);
    }
  }

  // Remove empty groups
  return Object.fromEntries(
    Object.entries(groups).filter(([, items]) => items.length > 0),
  ) as Record<DateGroup, T[]>;
}
