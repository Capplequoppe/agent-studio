import type { Epic, WorkItem } from '../../api/types';
import { formatters } from '../../utils/formatters';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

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
 * - Uses StatusBadge and PriorityBadge components for consistent styling
 */
export function WorkItemRow({ workItem, epic, onClick }: WorkItemRowProps) {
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
        <StatusBadge status={workItem.status} size="small" />
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <PriorityBadge priority={workItem.priority} size="small" />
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
