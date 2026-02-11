import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  /**
   * Icon component from lucide-react
   */
  icon: LucideIcon;
  /**
   * Icon size in pixels (default: 48)
   */
  iconSize?: number;
  /**
   * Icon color class (default: text-gray-400)
   */
  iconColor?: string;
  /**
   * Main heading text
   */
  title: string;
  /**
   * Descriptive message explaining why empty and what to do
   */
  message: string | ReactNode;
  /**
   * Primary call-to-action button
   */
  action?: {
    label: string;
    onClick: () => void;
    /**
     * Show loading spinner (default: false)
     */
    loading?: boolean;
  };
  /**
   * Secondary action (e.g., "Clear Filters", "Learn More")
   */
  secondary?: {
    label: string;
    onClick: () => void;
  };
  /**
   * Compact mode for smaller spaces (e.g., kanban columns)
   */
  compact?: boolean;
}

/**
 * EmptyState Component
 *
 * A reusable empty state component that provides consistent visual design
 * and messaging when lists, collections, or search results are empty.
 *
 * Features:
 * - Large, colorful icon for visual appeal
 * - Clear heading and descriptive message
 * - Primary and secondary action buttons
 * - Compact mode for constrained spaces
 * - Mobile responsive
 * - Accessible (semantic HTML, ARIA attributes)
 *
 * Usage:
 * ```tsx
 * <EmptyState
 *   icon={Clipboard}
 *   title="No plans yet"
 *   message="Create your first plan to get started."
 *   action={{
 *     label: "Create Plan",
 *     onClick: () => navigate('/plans/new')
 *   }}
 * />
 * ```
 *
 * Follows DDD:
 * - Generic UI component (not domain-specific)
 * - Domain context provided via props
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic or state
 * - Delegates actions via callbacks
 *
 * Follows Clean Code:
 * - Self-documenting prop names
 * - Single responsibility: render empty state
 * - Reusable across all views
 *
 * Follows SOLID:
 * - SRP: Only renders empty state UI
 * - OCP: Customizable via props without modification
 * - DIP: Depends on callback interfaces
 */
export function EmptyState({
  icon: Icon,
  iconSize = 48,
  iconColor = 'text-gray-400',
  title,
  message,
  action,
  secondary,
  compact = false,
}: EmptyStateProps) {
  if (compact) {
    // Compact mode for smaller spaces (e.g., kanban columns)
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
        <Icon className={`${iconColor} mb-2`} size={32} aria-hidden="true" />
        <h3 className="text-sm font-medium text-gray-900 mb-1">{title}</h3>
        {typeof message === 'string' ? (
          <p className="text-xs text-gray-600">{message}</p>
        ) : (
          <div className="text-xs text-gray-600">{message}</div>
        )}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            disabled={action.loading}
            className="mt-3 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {action.loading ? 'Loading...' : action.label}
          </button>
        )}
      </div>
    );
  }

  // Full mode for main views
  return (
    <output
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
      aria-live="polite"
    >
      {/* Icon */}
      <Icon
        className={`${iconColor} mb-4`}
        size={iconSize}
        aria-hidden="true"
      />

      {/* Title */}
      <h2 className="text-xl font-semibold text-gray-900 mb-2">{title}</h2>

      {/* Message */}
      {typeof message === 'string' ? (
        <p className="text-gray-600 mb-6 max-w-md">{message}</p>
      ) : (
        <div className="text-gray-600 mb-6 max-w-md">{message}</div>
      )}

      {/* Primary Action */}
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          disabled={action.loading}
          className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {action.loading ? 'Loading...' : action.label}
        </button>
      )}

      {/* Secondary Action */}
      {secondary && (
        <button
          type="button"
          onClick={secondary.onClick}
          className="mt-3 text-sm text-gray-600 hover:text-gray-900 focus:outline-none focus:underline"
        >
          {secondary.label}
        </button>
      )}
    </output>
  );
}
