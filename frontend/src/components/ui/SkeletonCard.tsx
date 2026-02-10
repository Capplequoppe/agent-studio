import { Skeleton } from './Skeleton';
import { SkeletonText } from './SkeletonText';

/**
 * Skeleton for card content (title + description + metadata)
 *
 * Represents a typical card layout with title, description, and metadata row.
 * Matches the structure of plan/epic/work item cards.
 */
export function SkeletonCard() {
  return (
    <div
      className="border rounded-lg p-4 space-y-4"
      aria-busy="true"
      aria-label="Loading card"
    >
      {/* Title */}
      <Skeleton className="h-6 w-2/3" />

      {/* Description */}
      <SkeletonText lines={2} />

      {/* Metadata row */}
      <div className="flex gap-4 items-center">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}
