import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

/**
 * Base skeleton component with pulsing animation
 *
 * Provides a loading placeholder with consistent styling and animation.
 * Use for async content loading to improve perceived performance.
 */
export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-gray-200', className)}
      {...props}
    />
  );
}
