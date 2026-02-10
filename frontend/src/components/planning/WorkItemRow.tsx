import type { Epic, WorkItem } from '../../api/types';
import { PRIORITY_COLORS, STATUS_COLORS } from '../../utils/constants';
import { formatters } from '../../utils/formatters';
import { Badge } from '../ui/Badge';

export interface WorkItemRowProps {
  workItem: WorkItem;
  epic?: Epic;
  onClick: () => void;
}

/**
 * WorkItemRow Component
 *
 * Displays a single work item as a table row.
 * Shows: Title, Status badge, Priority badge, Epic name, Criteria count, Created date
 *
 * Follows Clean Code principles:
 * - Single Responsibility: Only renders table row
 * - Pure presentation component
 * - Delegates status/priority coloring to constants
 */
export function WorkItemRow({ workItem, epic, onClick }: WorkItemRowProps) {
  const statusColor =
    STATUS_COLORS[workItem.status] ?? 'bg-gray-100 text-gray-800';
  const priorityColor =
    PRIORITY_COLORS[workItem.priority] ?? 'bg-gray-100 text-gray-800';

  const statusLabel = workItem.status
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const priorityLabel =
    workItem.priority.charAt(0).toUpperCase() + workItem.priority.slice(1);

  return (
    <tr
      className="hover:bg-gray-50 cursor-pointer transition-colors"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={0}
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm font-medium text-gray-900 hover:text-blue-600">
          {workItem.title}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <Badge className={statusColor}>{statusLabel}</Badge>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <Badge className={priorityColor}>{priorityLabel}</Badge>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
        {epic?.title ?? '-'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
        {workItem.acceptanceCriteria.length}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
        {formatters.formatDate(workItem.createdAt)}
      </td>
    </tr>
  );
}
