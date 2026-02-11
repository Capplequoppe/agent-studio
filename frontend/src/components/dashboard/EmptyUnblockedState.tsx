/**
 * EmptyUnblockedState Component
 *
 * Displays when there are no unblocked work items available.
 * Shows an encouraging message to users.
 *
 * Follows Clean Code:
 * - Single responsibility (only renders empty state)
 * - Descriptive naming
 *
 * Follows SOLID:
 * - SRP: Only renders empty state UI
 * - OCP: Easy to customize message/icon without changing structure
 */
export function EmptyUnblockedState() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-8">
      <div className="flex flex-col items-center justify-center text-center">
        <div className="text-5xl mb-3" aria-hidden="true">
          ✅
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          All tasks are blocked or complete!
        </h3>
        <p className="text-sm text-gray-600">
          Great job staying on top of dependencies.
        </p>
      </div>
    </div>
  );
}
