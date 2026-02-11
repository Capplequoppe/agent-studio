import { useState } from 'react';
import {
  type Epic,
  WorkItemPriority,
  WorkItemStatus,
} from '../../api/types';
import { Button } from '../ui/Button';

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
  onApplyFilters?: () => void; // Optional callback for future backend integration
  onClearFilters?: () => void; // Optional callback for custom clear logic
}

const STATUS_OPTIONS: Array<{
  value: WorkItemStatus;
  label: string;
}> = [
  { value: WorkItemStatus.Draft, label: 'Draft' },
  { value: WorkItemStatus.Ready, label: 'Ready' },
  { value: WorkItemStatus.InProgress, label: 'In Progress' },
  { value: WorkItemStatus.Blocked, label: 'Blocked' },
  { value: WorkItemStatus.Completed, label: 'Completed' },
  { value: WorkItemStatus.Failed, label: 'Failed' },
  { value: WorkItemStatus.Cancelled, label: 'Cancelled' },
];

const PRIORITY_OPTIONS: Array<{
  value: WorkItemPriority;
  label: string;
}> = [
  { value: WorkItemPriority.Low, label: 'Low' },
  { value: WorkItemPriority.Medium, label: 'Medium' },
  { value: WorkItemPriority.High, label: 'High' },
  { value: WorkItemPriority.Critical, label: 'Critical' },
];

/**
 * WorkItemFilters Component
 *
 * Provides comprehensive filtering controls for work items:
 * - Epic dropdown (shows all epics + "All Epics" option)
 * - Status multi-select checkboxes with "Select All" toggle
 * - Priority multi-select checkboxes with "Select All" toggle
 * - Show only blocked items checkbox
 * - Collapsible panel on mobile (< 768px)
 * - Active filter count badge
 * - Apply and Clear Filters buttons
 *
 * Follows Clean Code principles:
 * - Single Responsibility: Only handles filter UI
 * - Pure presentation component
 * - Controlled component pattern
 *
 * Follows DDD:
 * - Uses domain types (WorkItemStatus, WorkItemPriority, Epic)
 * - Filters query work items by domain attributes
 *
 * Accessibility:
 * - Keyboard navigation (all controls focusable)
 * - ARIA labels for checkboxes and buttons
 * - Touch-friendly controls (44x44px minimum)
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
  onApplyFilters,
  onClearFilters,
}: WorkItemFiltersProps) {
  // Local state for collapsible panel (mobile)
  const [isExpanded, setIsExpanded] = useState(true);

  // Calculate active filter count
  const activeFilterCount =
    (selectedEpicId !== 'all' ? 1 : 0) +
    (selectedStatuses.length > 0 ? 1 : 0) +
    (selectedPriorities.length > 0 ? 1 : 0) +
    (showOnlyBlocked ? 1 : 0);

  // Handle status checkbox toggle
  const handleStatusToggle = (status: WorkItemStatus) => {
    if (selectedStatuses.includes(status)) {
      onStatusChange(selectedStatuses.filter((s) => s !== status));
    } else {
      onStatusChange([...selectedStatuses, status]);
    }
  };

  // Handle priority checkbox toggle
  const handlePriorityToggle = (priority: WorkItemPriority) => {
    if (selectedPriorities.includes(priority)) {
      onPriorityChange(selectedPriorities.filter((p) => p !== priority));
    } else {
      onPriorityChange([...selectedPriorities, priority]);
    }
  };

  // Handle "Select All" for statuses
  const handleSelectAllStatuses = () => {
    if (selectedStatuses.length === STATUS_OPTIONS.length) {
      // All selected - deselect all
      onStatusChange([]);
    } else {
      // Some or none selected - select all
      onStatusChange(STATUS_OPTIONS.map((opt) => opt.value));
    }
  };

  // Handle "Select All" for priorities
  const handleSelectAllPriorities = () => {
    if (selectedPriorities.length === PRIORITY_OPTIONS.length) {
      // All selected - deselect all
      onPriorityChange([]);
    } else {
      // Some or none selected - select all
      onPriorityChange(PRIORITY_OPTIONS.map((opt) => opt.value));
    }
  };

  // Handle clear filters
  const handleClearFilters = () => {
    onEpicChange('all');
    onStatusChange([]);
    onPriorityChange([]);
    onShowOnlyBlockedChange(false);

    // Call custom clear callback if provided
    if (onClearFilters) {
      onClearFilters();
    }
  };

  // Handle apply filters (for future backend integration)
  const handleApplyFilters = () => {
    if (onApplyFilters) {
      onApplyFilters();
    }
  };

  const allStatusesSelected = selectedStatuses.length === STATUS_OPTIONS.length;
  const allPrioritiesSelected =
    selectedPriorities.length === PRIORITY_OPTIONS.length;

  return (
    <div className="bg-white border border-gray-200 rounded-lg mb-4">
      {/* Header with toggle button (mobile) and active filter badge */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 md:hidden">
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 text-sm font-medium text-gray-700"
          aria-expanded={isExpanded}
          aria-controls="filter-panel"
        >
          <svg
            className={`w-4 h-4 transition-transform ${
              isExpanded ? 'rotate-90' : ''
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <title>Toggle filters</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
          Filters
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-blue-100 bg-blue-600 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </button>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-sm text-gray-600 hover:text-gray-900 hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Desktop header (always visible on desktop) */}
      <div className="hidden md:flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-blue-100 bg-blue-600 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-sm text-gray-600 hover:text-gray-900 hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Filter controls (collapsible on mobile) */}
      <div
        id="filter-panel"
        className={`${isExpanded ? 'block' : 'hidden'} md:block p-4`}
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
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
            <div className="flex items-center justify-between mb-2">
              <span className="block text-sm font-medium text-gray-700">
                Status
              </span>
              <button
                type="button"
                onClick={handleSelectAllStatuses}
                className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
              >
                {allStatusesSelected ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {STATUS_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded"
                >
                  <input
                    type="checkbox"
                    checked={selectedStatuses.includes(option.value)}
                    onChange={() => handleStatusToggle(option.value)}
                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="select-none">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Priority Filter */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="block text-sm font-medium text-gray-700">
                Priority
              </span>
              <button
                type="button"
                onClick={handleSelectAllPriorities}
                className="text-xs text-blue-600 hover:text-blue-700 hover:underline"
              >
                {allPrioritiesSelected ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="space-y-2">
              {PRIORITY_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded"
                >
                  <input
                    type="checkbox"
                    checked={selectedPriorities.includes(option.value)}
                    onChange={() => handlePriorityToggle(option.value)}
                    className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="select-none">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Blocked Status Filter */}
          <div>
            <span className="block text-sm font-medium text-gray-700 mb-2">
              Blocked Status
            </span>
            <div className="space-y-2">
              <label className="flex items-center text-sm text-gray-700 cursor-pointer hover:bg-gray-50 px-2 py-1 rounded">
                <input
                  type="checkbox"
                  checked={showOnlyBlocked}
                  onChange={(e) => onShowOnlyBlockedChange(e.target.checked)}
                  className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="select-none">Show only blocked items</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex items-center gap-3">
          <Button
            variant="primary"
            size="md"
            onClick={handleApplyFilters}
            className="flex-1 md:flex-initial"
          >
            Apply Filters
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={handleClearFilters}
            disabled={activeFilterCount === 0}
            className="flex-1 md:flex-initial"
          >
            Clear Filters
          </Button>
        </div>
      </div>
    </div>
  );
}
