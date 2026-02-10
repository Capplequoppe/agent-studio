/**
 * Barrel export for React Query hooks
 *
 * All hooks follow consistent patterns:
 * - Hierarchical cache keys respecting aggregate boundaries
 * - Optimistic updates with rollback on error
 * - Toast notifications for user feedback
 * - Proper cache invalidation on success
 */

export * from './usePlans';
export * from './useEpics';
export * from './useWorkItems';
export * from './useDependencies';
export * from './useSync';
