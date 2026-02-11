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
 * Mobile (<768px): Always full-screen for better UX
 * Desktop (≥768px): Constrained by size prop
 */
function getSizeClass(size: 'sm' | 'md' | 'lg' | 'xl'): string {
  switch (size) {
    case 'sm':
      return 'w-full h-full md:h-auto md:w-auto md:max-w-sm'; // 384px on desktop
    case 'md':
      return 'w-full h-full md:h-auto md:w-auto md:max-w-md'; // 448px on desktop
    case 'lg':
      return 'w-full h-full md:h-auto md:w-auto md:max-w-lg'; // 512px on desktop
    case 'xl':
      return 'w-full h-full md:h-auto md:w-auto md:max-w-xl'; // 576px on desktop
    default:
      return 'w-full h-full md:h-auto md:w-auto md:max-w-md';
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

        {/* Modal container - Full-screen on mobile, centered on desktop */}
        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center md:p-4 text-center">
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 md:scale-95"
              enterTo="opacity-100 md:scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 md:scale-100"
              leaveTo="opacity-0 md:scale-95"
            >
              <DialogPanel
                className={`${sizeClass} transform overflow-hidden md:rounded-lg bg-white text-left align-middle shadow-xl transition-all flex flex-col`}
              >
                {/* Header - Sticky on mobile for long content */}
                <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 md:px-6 md:py-4 bg-white sticky top-0 z-10">
                  <DialogTitle
                    as="h2"
                    className="text-base md:text-lg font-semibold text-gray-900"
                  >
                    {title}
                  </DialogTitle>
                  <button
                    type="button"
                    ref={closeButtonRef}
                    onClick={onClose}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

                {/* Body - Scrollable */}
                <div className="px-4 py-4 md:px-6 md:py-4 overflow-y-auto flex-1">
                  {children}
                </div>

                {/* Footer (optional) - Sticky on mobile */}
                {footer && (
                  <div className="border-t border-gray-200 px-4 py-3 md:px-6 md:py-4 bg-gray-50 sticky bottom-0">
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
