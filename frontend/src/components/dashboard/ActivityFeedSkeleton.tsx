/**
 * ActivityFeedSkeleton Component
 *
 * Loading skeleton matching activity feed structure
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 *
 * Follows SOLID:
 * - SRP: Only displays loading state
 */
export function ActivityFeedSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="h-6 bg-gray-200 rounded w-40 mb-4 animate-pulse" />
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i}>
            <div className="h-4 bg-gray-200 rounded w-20 mb-2 animate-pulse" />
            <div className="space-y-2">
              {[...Array(2)].map((_, j) => (
                <div key={j} className="p-3 rounded-lg">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2 animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
