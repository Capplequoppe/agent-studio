import type { ReactNode } from 'react';

/**
 * Badge component (to be implemented in Phase 2)
 *
 * Pattern: Small status/category indicator
 * - Use STATUS_COLORS or PRIORITY_COLORS from constants.ts
 * - Rounded pill shape
 * - Compact padding
 *
 * Usage:
 * <Badge variant="success">Active</Badge>
 * <Badge variant="warning">Pending</Badge>
 */

export interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  children: ReactNode;
  className?: string;
}

export function Badge(_props: BadgeProps): JSX.Element {
  throw new Error(
    'Badge not implemented yet. Implement when first used in Phase 2.',
  );
}
