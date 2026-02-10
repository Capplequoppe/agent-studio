import type { Epic, WorkItemPriority, WorkItemStatus } from '../../api/types';

export interface WorkItemFiltersProps {
  epics: Epic[];
  selectedEpicId: string | 'all';
  selectedStatuses: WorkItemStatus[];
  selectedPriorities: WorkItemPriority[];
  showOnlyBlocked: boolean;
  onEpicChange: (epicId: string) => void;
  onStatusChange: (statuses: WorkItemStatus[]) => void;
  onPriorityChange: (priorities: WorkItemPriority[]) => void;
  onShowOnlyBlockedChange: (showOnlyBlocked: boolean) => void;
}

const STATUS_OPTIONS = [
  { value: 'ready', label: 'Ready' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
] as const;

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
] as const;

/**
 * WorkItemFilters Component
 *
 * Provides filtering controls for work items:
 * - Epic dropdown (shows all epics + "All Epics" option)
 * - Status multi-select checkboxes
 * - Priority multi-select checkboxes
 * - Show only blocked items checkbox
 *
 * Follows Clean Code principles:
 * - Single Responsibility: Only handles filter UI
 * - Pure presentation component
 * - Controlled component pattern
 */
export function WorkItemFilters({
  epics,
  selectedEpicId,
  selectedStatuses,
  selectedPriorities,
  showOnlyBlocked,
  onEpicChange,
  onStatusChange,
  onPriorityChange,
  onShowOnlyBlockedChange,
}: WorkItemFiltersProps) {
  const handleStatusToggle = (status: WorkItemStatus) => {
    if (selectedStatuses.includes(status)) {
      onStatusChange(selectedStatuses.filter((s) => s !== status));
    } else {
      onStatusChange([...selectedStatuses, status]);
    }
  };

  const handlePriorityToggle = (priority: WorkItemPriority) => {
    if (selectedPriorities.includes(priority)) {
      onPriorityChange(selectedPriorities.filter((p) => p !== priority));
    } else {
      onPriorityChange([...selectedPriorities, priority]);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Epic Filter */}
        <div>
          <label
            htmlFor="epic-filter"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Epic
          </label>
          <select
            id="epic-filter"
            value={selectedEpicId}
            onChange={(e) => onEpicChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Epics</option>
            {epics.map((epic) => (
              <option key={epic.id} value={epic.id}>
                {epic.title}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <span className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </span>
          <div className="space-y-2">
            {STATUS_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex items-center text-sm text-gray-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedStatuses.includes(
                    option.value as WorkItemStatus,
                  )}
                  onChange={() =>
                    handleStatusToggle(option.value as WorkItemStatus)
                  }
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>

        {/* Priority Filter */}
        <div>
          <span className="block text-sm font-medium text-gray-700 mb-2">
            Priority
          </span>
          <div className="space-y-2">
            {PRIORITY_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex items-center text-sm text-gray-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedPriorities.includes(
                    option.value as WorkItemPriority,
                  )}
                  onChange={() =>
                    handlePriorityToggle(option.value as WorkItemPriority)
                  }
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>

        {/* Blocked Filter */}
        <div>
          <span className="block text-sm font-medium text-gray-700 mb-2">
            Blocked Status
          </span>
          <div className="space-y-2">
            <label className="flex items-center text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showOnlyBlocked}
                onChange={(e) => onShowOnlyBlockedChange(e.target.checked)}
                className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              Show only blocked items
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
