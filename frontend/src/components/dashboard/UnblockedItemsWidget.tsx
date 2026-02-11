import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getUnblockedItems } from '../../api/endpoints/plans';
import {
  sortByPriority,
  type UnblockedWorkItem,
} from '../../utils/priority-sort';
import { EmptyUnblockedState } from './EmptyUnblockedState';
import { UnblockedItemsSkeleton } from './UnblockedItemsSkeleton';
import { UnblockedWorkItemCard } from './UnblockedWorkItemCard';

// TODO: Import WorkItemDetail modal when implementing modal integration
// For now, this is a placeholder
interface WorkItemDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId: string;
  workItemId: string;
}

function WorkItemDetailModalPlaceholder({
  isOpen,
  onClose,
  planId,
  workItemId,
}: WorkItemDetailModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-md">
        <h2 className="text-xl font-bold mb-4">Work Item Detail</h2>
        <p className="mb-4">
          Plan ID: {planId}
          <br />
          Work Item ID: {workItemId}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}

/**
 * UnblockedItemsWidget Component
 *
 * Dashboard widget showing unblocked work items across all plans.
 * Helps teams quickly identify which tasks are ready to be worked on.
 *
 * Features:
 * - Displays up to 10 unblocked work items
 * - Priority sorting (critical → high → medium → low)
 * - Click to open work item detail modal
 * - Refresh button to manually reload data
 * - "View All" link to filtered work items page
 * - Empty state when no unblocked items
 * - Loading skeleton during data fetch
 * - Mobile responsive (full-width on small screens)
 *
 * Follows DDD:
 * - Widget queries work items across plan aggregates
 * - Presents unblocked items (computed from dependencies)
 *
 * Follows Clean Architecture:
 * - Component handles presentation (UI)
 * - API endpoint aggregates across plans
 * - Sorting logic in utility function
 *
 * Follows Clean Code:
 * - Single responsibility per component
 * - Clear component naming
 * - Extracted sorting logic
 *
 * Follows SOLID:
 * - SRP: Widget displays list, modal displays detail
 * - OCP: Easy to add filtering without changing widget
 * - DIP: Widget depends on unblocked items API interface
 */
export function UnblockedItemsWidget() {
  const [selectedItem, setSelectedItem] = useState<UnblockedWorkItem | null>(
    null,
  );

  // Fetch unblocked items
  const {
    data: unblockedItems = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['unblocked-items'],
    queryFn: getUnblockedItems,
    select: (items) => sortByPriority(items).slice(0, 10),
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 2 * 60 * 1000, // Auto-refresh every 2 minutes
  });

  const handleRefresh = () => {
    refetch();
  };

  const handleItemClick = (item: UnblockedWorkItem) => {
    setSelectedItem(item);
  };

  const handleCloseModal = () => {
    setSelectedItem(null);
  };

  // Loading state
  if (isLoading) {
    return <UnblockedItemsSkeleton />;
  }

  // Empty state
  if (!unblockedItems || unblockedItems.length === 0) {
    return <EmptyUnblockedState />;
  }

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 p-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            Ready to Work On
            <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
              {unblockedItems.length}
            </span>
          </h3>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isFetching}
            className="text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 rounded p-1"
            title="Refresh unblocked items"
            aria-label="Refresh unblocked items"
          >
            <RefreshCw size={18} className={isFetching ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* List */}
        <div className="space-y-2 flex-1 overflow-y-auto">
          {unblockedItems.map((item) => (
            <UnblockedWorkItemCard
              key={item.id}
              item={item}
              onClick={handleItemClick}
            />
          ))}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-gray-200">
          <Link
            to="/plans/work-items?status=ready&blocked=false"
            className="block text-sm text-blue-600 hover:text-blue-700 hover:underline text-center font-medium"
          >
            View All →
          </Link>
        </div>
      </div>

      {/* Work Item Detail Modal */}
      {selectedItem && (
        <WorkItemDetailModalPlaceholder
          isOpen={!!selectedItem}
          onClose={handleCloseModal}
          planId={selectedItem.planId}
          workItemId={selectedItem.id}
        />
      )}
    </>
  );
}
