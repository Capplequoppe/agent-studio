/**
 * Filter Encoding Utilities
 *
 * Encodes and decodes filter state to/from URL query parameters.
 * Handles comma-separated values, validation, and special characters.
 *
 * Follows Clean Code principles:
 * - Pure functions with no side effects
 * - Clear naming and single responsibility
 * - Defensive validation with graceful degradation
 */

import { WorkItemPriority, WorkItemStatus } from '../api/types';

export interface WorkItemFilters {
  statuses: WorkItemStatus[];
  priorities: WorkItemPriority[];
  epicId: string | null;
  showOnlyBlocked: boolean;
}

/**
 * Valid status values for validation
 */
const VALID_STATUSES: WorkItemStatus[] = [
  WorkItemStatus.Draft,
  WorkItemStatus.Ready,
  WorkItemStatus.InProgress,
  WorkItemStatus.Blocked,
  WorkItemStatus.Completed,
  WorkItemStatus.Failed,
  WorkItemStatus.Cancelled,
];

/**
 * Valid priority values for validation
 */
const VALID_PRIORITIES: WorkItemPriority[] = [
  WorkItemPriority.Low,
  WorkItemPriority.Medium,
  WorkItemPriority.High,
  WorkItemPriority.Critical,
];

/**
 * Type guard for WorkItemStatus
 */
function isValidStatus(value: string): value is WorkItemStatus {
  return VALID_STATUSES.includes(value as WorkItemStatus);
}

/**
 * Type guard for WorkItemPriority
 */
function isValidPriority(value: string): value is WorkItemPriority {
  return VALID_PRIORITIES.includes(value as WorkItemPriority);
}

/**
 * Encodes filters into URL query parameters
 *
 * @param filters - Filter state to encode
 * @returns URLSearchParams ready to use with setSearchParams
 *
 * @example
 * const params = encodeFilters({
 *   statuses: ['ready', 'in_progress'],
 *   priorities: ['high'],
 *   epicId: '123',
 *   showOnlyBlocked: true,
 * });
 * // params.toString() => "status=ready,in_progress&priority=high&epic=123&blocked=true"
 */
export function encodeFilters(filters: WorkItemFilters): URLSearchParams {
  const params = new URLSearchParams();

  // Encode statuses (comma-separated)
  if (filters.statuses.length > 0) {
    params.set('status', filters.statuses.join(','));
  }

  // Encode priorities (comma-separated)
  if (filters.priorities.length > 0) {
    params.set('priority', filters.priorities.join(','));
  }

  // Encode epic ID
  if (filters.epicId && filters.epicId !== 'all') {
    params.set('epic', filters.epicId);
  }

  // Encode blocked filter
  if (filters.showOnlyBlocked) {
    params.set('blocked', 'true');
  }

  return params;
}

/**
 * Decodes filters from URL query parameters
 *
 * Invalid values are filtered out gracefully without throwing errors.
 * Missing parameters return empty arrays/null values.
 *
 * @param searchParams - URLSearchParams to decode
 * @returns Decoded filter state
 *
 * @example
 * const params = new URLSearchParams('status=ready,invalid,in_progress&priority=high&epic=123');
 * const filters = decodeFilters(params);
 * // filters => {
 * //   statuses: ['ready', 'in_progress'], // 'invalid' filtered out
 * //   priorities: ['high'],
 * //   epicId: '123',
 * //   showOnlyBlocked: false,
 * // }
 */
export function decodeFilters(searchParams: URLSearchParams): WorkItemFilters {
  const statusParam = searchParams.get('status');
  const priorityParam = searchParams.get('priority');
  const epicParam = searchParams.get('epic');
  const blockedParam = searchParams.get('blocked');

  // Decode statuses
  const statuses: WorkItemStatus[] = statusParam
    ? statusParam.split(',').filter(isValidStatus)
    : [];

  // Decode priorities
  const priorities: WorkItemPriority[] = priorityParam
    ? priorityParam.split(',').filter(isValidPriority)
    : [];

  // Decode epic ID (basic UUID validation)
  const epicId = epicParam && isValidEpicId(epicParam) ? epicParam : null;

  // Decode blocked filter
  const showOnlyBlocked = blockedParam === 'true';

  return {
    statuses,
    priorities,
    epicId,
    showOnlyBlocked,
  };
}

/**
 * Validates epic ID format (UUID or 'all')
 *
 * @param value - Value to validate
 * @returns True if valid epic ID
 */
function isValidEpicId(value: string): boolean {
  if (value === 'all') return false; // 'all' is not a real epic ID
  // Basic UUID format check (not exhaustive, but good enough)
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

/**
 * Checks if filters are empty (all filters cleared)
 *
 * @param filters - Filters to check
 * @returns True if no filters are active
 */
export function isEmptyFilters(filters: WorkItemFilters): boolean {
  return (
    filters.statuses.length === 0 &&
    filters.priorities.length === 0 &&
    filters.epicId === null &&
    !filters.showOnlyBlocked
  );
}

/**
 * Creates empty filters (default state)
 *
 * @returns Empty filter state
 */
export function createEmptyFilters(): WorkItemFilters {
  return {
    statuses: [],
    priorities: [],
    epicId: null,
    showOnlyBlocked: false,
  };
}
