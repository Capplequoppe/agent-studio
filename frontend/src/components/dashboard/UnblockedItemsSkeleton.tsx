/**
 * UnblockedItemsSkeleton Component
 *
 * Loading skeleton for unblocked items widget.
 * Matches the structure of the actual list for smooth loading transition.
 *
 * Follows Clean Code:
 * - Single responsibility (loading state)
 * - Consistent with actual component structure
 *
 * Follows SOLID:
 * - SRP: Only renders loading skeleton
 */
export function UnblockedItemsSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-4">
        <div className="h-6 bg-gray-200 rounded w-48 animate-pulse" />
        <div className="h-5 w-5 bg-gray-200 rounded animate-pulse" />
      </div>

      {/* List skeleton */}
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={`skeleton-${i}`}
            className="p-3 rounded-lg border border-gray-100 animate-pulse"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0 space-y-2">
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded w-1/3" />
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <div className="h-6 w-16 bg-gray-200 rounded-full" />
                <div className="h-6 w-20 bg-gray-200 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer skeleton */}
      <div className="mt-4 h-5 bg-gray-200 rounded w-24 mx-auto animate-pulse" />
    </div>
  );
}
