import type { ReactNode } from 'react';

/**
 * Card component (to be implemented in Phase 3)
 *
 * Pattern: Container with border and shadow
 * - White background
 * - Border radius
 * - Optional padding
 * - Optional hover effect
 *
 * Usage:
 * <Card>
 *   <h3>Epic Title</h3>
 *   <p>Epic description...</p>
 * </Card>
 */

export interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card(_props: CardProps): JSX.Element {
  throw new Error(
    'Card not implemented yet. Implement when first used in Phase 3.',
  );
}
