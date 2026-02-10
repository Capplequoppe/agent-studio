/**
 * Format date to readable string
 * Example: "Feb 9, 2026"
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60)
    return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return formatDate(d);
}

/**
 * Format status to human-readable label
 */
export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    ready: 'Ready',
    in_progress: 'In Progress',
    blocked: 'Blocked',
    completed: 'Completed',
    failed: 'Failed',
  };

  return statusMap[status] ?? status;
}

/**
 * Format priority to human-readable label
 */
export function formatPriority(priority: string): string {
  const priorityMap: Record<string, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    critical: 'Critical',
  };

  return priorityMap[priority] ?? priority;
}

/**
 * Exported formatters object for easier imports
 */
export const formatters = {
  formatDate,
  formatRelativeTime,
  formatStatus,
  formatPriority,
};
