/**
 * UI Components
 *
 * Placeholder components with TypeScript interfaces.
 * Implement as-needed in Phase 2+ (build-as-needed philosophy).
 */

/**
 * Loading State Wrapper
 */
export * from '../LoadingState';
export * from './Badge';
export * from './Button';
export * from './Card';
export * from './Input';
export * from './Modal';
export * from './Select';

/**
 * Skeleton Loaders
 *
 * Loading state components for async operations.
 * Improves perceived performance and prevents layout shift.
 */
export * from './Skeleton';
export * from './SkeletonCard';
export * from './SkeletonList';
export * from './SkeletonTable';
export * from './SkeletonText';
export * from './TextArea';

/**
 * Empty State Component
 *
 * Reusable empty state component for lists and collections.
 * Provides consistent messaging and CTAs when data is empty.
 */
export * from './EmptyState';

/**
 * Error State Component
 *
 * Reusable error state component with retry functionality.
 * Provides consistent error messaging and recovery actions.
 */
export * from './ErrorState';

/**
 * Progress Bar Component
 *
 * Loading indicator for long-running operations.
 * Shows progress percentage with optional cancel button.
 */
export * from './ProgressBar';

/**
 * Offline Indicator Component
 *
 * Banner that shows when the user goes offline.
 * Automatically hides when connection is restored.
 */
export * from './OfflineIndicator';
