import { Skeleton } from './Skeleton';

/**
 * Skeleton for text lines
 *
 * Displays multiple skeleton lines to represent text content.
 * Last line is automatically shortened to 60% width for natural appearance.
 */
export interface SkeletonTextProps {
  lines?: number;
  className?: string;
}

export function SkeletonText({ lines = 3, className }: SkeletonTextProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading text">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={`skeleton-text-${i}`}
          className="h-4 mb-2"
          style={{
            width: i === lines - 1 ? '60%' : '100%',
          }}
        />
      ))}
    </div>
  );
}
