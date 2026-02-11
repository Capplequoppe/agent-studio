/**
 * Calculate plan progress based on completed work items
 *
 * @param completedCount - Number of completed work items
 * @param totalCount - Total number of work items
 * @returns Progress percentage (0-100), rounded to nearest integer
 */
export function calculatePlanProgress(
  completedCount: number,
  totalCount: number,
): number {
  if (totalCount === 0) return 0;
  if (completedCount < 0 || totalCount < 0) return 0;
  if (completedCount > totalCount) return 100;

  return Math.round((completedCount / totalCount) * 100);
}

/**
 * Get progress color based on completion percentage
 *
 * @param progress - Progress percentage (0-100)
 * @returns Tailwind color class for progress bar
 */
export function getProgressColor(progress: number): string {
  if (progress >= 67) return 'bg-green-500';
  if (progress >= 34) return 'bg-yellow-500';
  return 'bg-red-500';
}
