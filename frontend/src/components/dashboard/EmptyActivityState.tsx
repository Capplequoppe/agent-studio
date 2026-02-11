/**
 * EmptyActivityState Component
 *
 * Displays empty state when no activity events exist
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 *
 * Follows SOLID:
 * - SRP: Only displays empty state
 */
export function EmptyActivityState() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="text-5xl mb-3">📊</div>
        <h3 className="text-lg font-semibold mb-1">No recent activity</h3>
        <p className="text-sm text-gray-600">
          Work item status changes will appear here.
        </p>
      </div>
    </div>
  );
}
