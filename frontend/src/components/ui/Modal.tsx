import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from '@headlessui/react';
import type { ReactNode } from 'react';
import { Fragment, useRef } from 'react';

/**
 * Modal component
 *
 * Features:
 * - Portal-based rendering to document.body via Headless UI
 * - Focus trap within modal
 * - Closes on backdrop click or Escape key
 * - Size variants (sm, md, lg, xl)
 * - Smooth transitions
 * - Accessibility (ARIA attributes, focus management)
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
  /**
   * Optional footer content (e.g., action buttons)
   * If not provided, modal body will extend to bottom
   */
  footer?: ReactNode;
}

/**
 * Get max-width class based on size prop
 */
function getSizeClass(size: 'sm' | 'md' | 'lg' | 'xl'): string {
  switch (size) {
    case 'sm':
      return 'max-w-sm'; // 384px
    case 'md':
      return 'max-w-md'; // 448px
    case 'lg':
      return 'max-w-lg'; // 512px
    case 'xl':
      return 'max-w-xl'; // 576px
    default:
      return 'max-w-md';
  }
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  footer,
}: ModalProps): JSX.Element {
  // Focus management - close button gets initial focus
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const sizeClass = getSizeClass(size);

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-50"
        onClose={onClose}
        initialFocus={closeButtonRef}
      >
        {/* Backdrop */}
        <TransitionChild
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div
            className="fixed inset-0 bg-black bg-opacity-25"
            aria-hidden="true"
          />
        </TransitionChild>

        {/* Modal container */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <DialogPanel
                className={`w-full ${sizeClass} transform overflow-hidden rounded-lg bg-white text-left align-middle shadow-xl transition-all`}
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                  <DialogTitle
                    as="h2"
                    className="text-lg font-semibold text-gray-900"
                  >
                    {title}
                  </DialogTitle>
                  <button
                    type="button"
                    ref={closeButtonRef}
                    onClick={onClose}
                    className="rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label="Close modal"
                  >
                    <svg
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <title>Close</title>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>

                {/* Body */}
                <div className="px-6 py-4">{children}</div>

                {/* Footer (optional) */}
                {footer && (
                  <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
                    {footer}
                  </div>
                )}
              </DialogPanel>
            </TransitionChild>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
