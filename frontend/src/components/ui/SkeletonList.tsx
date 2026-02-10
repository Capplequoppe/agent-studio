import { SkeletonCard } from './SkeletonCard';

/**
 * Skeleton for list of cards
 *
 * Displays multiple skeleton cards to represent a loading list.
 * Default count is 5 items.
 */
export interface SkeletonListProps {
  count?: number;
  className?: string;
}

export function SkeletonList({ count = 5, className }: SkeletonListProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading list">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={`skeleton-card-${i}`} />
      ))}
    </div>
  );
}
