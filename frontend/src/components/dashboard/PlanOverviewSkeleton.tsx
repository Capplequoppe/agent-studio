/**
 * PlanOverviewSkeleton - Loading skeleton for plan overview section
 *
 * Shows animated placeholders for 3 plan cards while data is loading.
 */
export function PlanOverviewSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 bg-gray-200 rounded w-32 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="p-4 bg-white rounded-lg border border-gray-200 animate-pulse"
          >
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-4 bg-gray-200 rounded w-full mb-1" />
            <div className="h-4 bg-gray-200 rounded w-2/3 mb-4" />
            <div className="h-2 bg-gray-200 rounded w-full mb-4" />
            <div className="flex gap-2">
              <div className="h-6 bg-gray-200 rounded w-16" />
              <div className="h-6 bg-gray-200 rounded w-20" />
            </div>
            <div className="h-3 bg-gray-200 rounded w-24 mt-3" />
          </div>
        ))}
      </div>
    </div>
  );
}
