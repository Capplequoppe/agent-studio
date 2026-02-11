import { useNavigate } from 'react-router-dom';
import type { ActivityEvent } from '../../api/types/activity';
import { formatRelativeTime } from '../../utils/formatters';
import { StatusBadge } from '../planning/StatusBadge';

export interface ActivityEntryProps {
  event: ActivityEvent;
}

/**
 * ActivityEntry Component
 *
 * Displays a single activity event with:
 * - Work item title (clickable)
 * - Status transition (old → new with badges)
 * - Relative timestamp
 * - Plan name
 *
 * Follows DDD:
 * - Visualizes ActivityEvent domain model
 *
 * Follows Clean Architecture:
 * - Depends on domain models (ActivityEvent)
 * - Pure presentation logic
 *
 * Follows SOLID:
 * - SRP: Only renders single activity entry
 * - OCP: Easy to extend with new event types
 * - DIP: Depends on ActivityEvent abstraction
 */
export function ActivityEntry({ event }: ActivityEntryProps) {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/plans/${event.planId}/work-items/${event.workItemId}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      className="w-full text-left p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p
            className="font-medium truncate text-gray-900"
            title={event.workItemTitle}
          >
            {event.workItemTitle}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={event.oldStatus} size="small" />
            <span className="text-gray-400" aria-label="changed to">
              →
            </span>
            <StatusBadge status={event.newStatus} size="small" />
          </div>
          <p className="text-xs text-gray-500 mt-1">{event.planName}</p>
        </div>
        <span className="text-xs text-gray-500 flex-shrink-0">
          {formatRelativeTime(event.timestamp)}
        </span>
      </div>
    </button>
  );
}
