import { cn } from '../../utils/cn';

export interface ProgressBarProps {
  /**
   * Current progress value (0-100)
   */
  value: number;

  /**
   * Optional label to display above progress bar
   */
  label?: string;

  /**
   * Size variant
   * @default "md"
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Show percentage text
   * @default true
   */
  showPercentage?: boolean;

  /**
   * Additional CSS classes
   */
  className?: string;

  /**
   * Callback when cancel button is clicked (makes progress bar cancellable)
   */
  onCancel?: () => void;
}

/**
 * Progress bar component for long-running operations
 *
 * Features:
 * - Displays progress percentage
 * - Optional label and cancel button
 * - Smooth animation
 * - Accessible (ARIA attributes)
 *
 * @example
 * ```tsx
 * <ProgressBar
 *   value={45}
 *   label="Syncing with GitLab..."
 *   onCancel={() => cancelSync()}
 * />
 * ```
 */
export function ProgressBar({
  value,
  label,
  size = 'md',
  showPercentage = true,
  className,
  onCancel,
}: ProgressBarProps) {
  // Clamp value between 0 and 100
  const clampedValue = Math.min(Math.max(value, 0), 100);

  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div
      className={cn('w-full', className)}
      role="progressbar"
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
    >
      {/* Label and percentage */}
      {(label ?? showPercentage) && (
        <div className="flex items-center justify-between mb-2">
          {label && <span className="text-sm text-gray-700">{label}</span>}
          {showPercentage && (
            <span className="text-sm font-medium text-gray-900">
              {clampedValue}%
            </span>
          )}
        </div>
      )}

      {/* Progress bar track */}
      <div
        className={cn(
          'w-full bg-gray-200 rounded-full overflow-hidden',
          sizeClasses[size],
        )}
      >
        {/* Progress bar fill */}
        <div
          className="h-full bg-blue-600 transition-all duration-300 ease-out"
          style={{ width: `${clampedValue}%` }}
        />
      </div>

      {/* Cancel button */}
      {onCancel && (
        <div className="flex justify-end mt-2">
          <button
            type="button"
            onClick={onCancel}
            className="text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
