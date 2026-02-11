import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { getActivity } from '../../api/endpoints/plans';
import { groupByDate } from '../../utils/date-grouping';
import { ActivityEntry } from './ActivityEntry';
import { ActivityFeedSkeleton } from './ActivityFeedSkeleton';
import { EmptyActivityState } from './EmptyActivityState';

/**
 * ActivityFeed Component
 *
 * Dashboard widget displaying timeline of recent work item status changes.
 *
 * Features:
 * - Last 20 status change events
 * - Grouped by date (Today, Yesterday, This Week, Earlier)
 * - Clickable entries navigate to work item detail
 * - Auto-refresh every 30 seconds
 * - Manual refresh button
 * - Scrollable container (max 400px)
 *
 * Follows DDD:
 * - Visualizes ActivityEvent domain events
 *
 * Follows Clean Architecture:
 * - Uses application service (getActivity)
 * - Depends on domain models (ActivityEvent)
 * - Presentation layer only
 *
 * Follows Clean Code:
 * - Single responsibility (display activity feed)
 * - Extracted date grouping to utility
 * - Descriptive component names
 *
 * Follows SOLID:
 * - SRP: Only displays activity feed
 * - OCP: Easy to add new activity types via ActivityEntry
 * - DIP: Depends on getActivity abstraction
 */
export function ActivityFeed() {
  const {
    data: events = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['activity'],
    queryFn: getActivity,
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  if (isLoading) {
    return <ActivityFeedSkeleton />;
  }

  if (events.length === 0) {
    return <EmptyActivityState />;
  }

  // Take last 20 events
  const recentEvents = events.slice(0, 20);

  // Group events by date
  const groupedEvents = groupByDate(recentEvents, (event) => event.timestamp);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-gray-600 hover:text-gray-900 p-1 rounded hover:bg-gray-100 transition-colors"
          title="Refresh activity"
          aria-label="Refresh activity"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto space-y-4">
        {Object.entries(groupedEvents).map(([dateGroup, events]) => (
          <div key={dateGroup}>
            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
              {dateGroup}
            </h4>
            <div className="space-y-2">
              {events.map((event) => (
                <ActivityEntry key={event.id} event={event} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
