import type { ReactNode } from 'react';

/**
 * Button component (to be implemented in Phase 2)
 *
 * Pattern: Variants for visual hierarchy
 * - primary: Main call-to-action (blue background)
 * - secondary: Secondary actions (gray background)
 * - danger: Destructive actions (red background)
 * - ghost: Subtle actions (transparent background)
 *
 * Usage:
 * <Button variant="primary" onClick={handleSave}>Save</Button>
 * <Button variant="danger" onClick={handleDelete}>Delete</Button>
 */

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  children: ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

export function Button(_props: ButtonProps): JSX.Element {
  throw new Error(
    'Button not implemented yet. Implement when first used in Phase 2.',
  );
}
