import { AlertCircle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ErrorStateProps {
  /**
   * Error title
   */
  title: string;

  /**
   * Error message/description
   */
  message: string;

  /**
   * Error type for icon and styling
   * @default "generic"
   */
  type?: 'network' | 'server' | 'notfound' | 'forbidden' | 'generic';

  /**
   * Retry callback - shows retry button when provided
   */
  onRetry?: () => void;

  /**
   * Whether retry is currently in progress
   * @default false
   */
  isRetrying?: boolean;

  /**
   * Additional CSS classes
   */
  className?: string;

  /**
   * Size variant
   * @default "default"
   */
  size?: 'compact' | 'default' | 'full';
}

/**
 * Error state component for displaying errors with retry functionality
 *
 * Features:
 * - Type-specific icons (network, server, 404, 403)
 * - Retry button with loading state
 * - Compact/default/full-page variants
 * - Accessible (semantic HTML, ARIA)
 *
 * @example
 * ```tsx
 * <ErrorState
 *   type="network"
 *   title="Unable to load plans"
 *   message="Check your connection and try again"
 *   onRetry={() => refetch()}
 *   isRetrying={isRefetching}
 * />
 * ```
 */
export function ErrorState({
  title,
  message,
  type = 'generic',
  onRetry,
  isRetrying = false,
  className,
  size = 'default',
}: ErrorStateProps) {
  const iconMap = {
    network: isRetrying ? Wifi : WifiOff,
    server: AlertCircle,
    notfound: AlertCircle,
    forbidden: AlertCircle,
    generic: AlertCircle,
  };

  const Icon = iconMap[type];

  const sizeClasses = {
    compact: 'p-4',
    default: 'p-8',
    full: 'min-h-[60vh] p-8',
  };

  const iconSizeClasses = {
    compact: 'w-8 h-8',
    default: 'w-12 h-12',
    full: 'w-16 h-16',
  };

  const titleSizeClasses = {
    compact: 'text-base',
    default: 'text-xl',
    full: 'text-2xl',
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        sizeClasses[size],
        className,
      )}
      role="alert"
      aria-live="polite"
    >
      {/* Icon */}
      <div
        className={cn(
          'text-red-500 mb-4',
          isRetrying && 'animate-spin',
          iconSizeClasses[size],
        )}
      >
        <Icon className="w-full h-full" aria-hidden="true" />
      </div>

      {/* Title */}
      <h3
        className={cn(
          'font-semibold text-gray-900 mb-2',
          titleSizeClasses[size],
        )}
      >
        {title}
      </h3>

      {/* Message */}
      <p className="text-gray-600 mb-6 max-w-md">{message}</p>

      {/* Retry button */}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className={cn(
            'inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-md font-medium',
            'hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'transition-colors',
          )}
          aria-label={isRetrying ? 'Retrying...' : 'Retry'}
        >
          <RefreshCw
            className={cn('w-4 h-4', isRetrying && 'animate-spin')}
            aria-hidden="true"
          />
          {isRetrying ? 'Retrying...' : 'Try Again'}
        </button>
      )}
    </div>
  );
}
