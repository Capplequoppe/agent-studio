import type { ReactNode } from 'react';

/**
 * Modal component (to be implemented in Phase 2)
 *
 * Pattern: Portal-based modal with backdrop
 * - Renders to document.body via React Portal
 * - Closes on backdrop click or Escape key
 * - Traps focus within modal
 *
 * Usage:
 * <Modal isOpen={isOpen} onClose={handleClose} title="Create Plan">
 *   <PlanForm onSubmit={handleSubmit} />
 * </Modal>
 */

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal(_props: ModalProps): JSX.Element {
  throw new Error(
    'Modal not implemented yet. Implement when first used in Phase 2.',
  );
}
