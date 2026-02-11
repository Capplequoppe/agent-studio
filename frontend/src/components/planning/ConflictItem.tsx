/**
 * ConflictItem Component
 *
 * Displays a single conflict with expand/collapse functionality.
 * Shows entity type, title, field name, and resolution options.
 *
 * Features:
 * - Expandable/collapsible details
 * - Entity type and title display
 * - Changed field indicator
 * - Side-by-side diff view when expanded
 * - Radio button resolution options (Keep Local / Use Remote)
 * - Keyboard accessible (button for expand/collapse)
 */

import { useState } from 'react';
import type { ConflictResolution, SyncConflict } from '../../api/types/sync';
import { ConflictDiff } from './ConflictDiff';

interface ConflictItemProps {
  conflict: SyncConflict;
  resolution: ConflictResolution | undefined;
  onResolutionChange: (resolution: ConflictResolution) => void;
}

/**
 * Format entity type for display
 */
function formatEntityType(entityType: 'epic' | 'work_item'): string {
  return entityType === 'epic' ? 'Epic' : 'Work Item';
}

/**
 * Format field name for display (capitalize first letter)
 */
function formatFieldName(field: string): string {
  return field.charAt(0).toUpperCase() + field.slice(1);
}

/**
 * Display a single conflict with resolution options
 */
export function ConflictItem({
  conflict,
  resolution,
  onResolutionChange,
}: ConflictItemProps): JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false);

  const entityType = formatEntityType(conflict.entityType);
  const fieldName = formatFieldName(conflict.field);

  return (
    <div className="rounded-lg border border-gray-300 bg-white p-4 shadow-sm">
      {/* Header - Clickable to expand/collapse */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between text-left hover:opacity-80"
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-900">{entityType}:</span>
          <span className="text-gray-900">{conflict.entityTitle}</span>
          <span className="text-sm text-gray-600">({fieldName} changed)</span>
        </div>
        <span
          className="text-gray-500"
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
        >
          {isExpanded ? '▼' : '▶'}
        </span>
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Side-by-side diff */}
          <ConflictDiff
            localValue={conflict.localValue}
            remoteValue={conflict.remoteValue}
          />

          {/* Resolution options */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">
              Choose resolution:
            </p>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`conflict-${conflict.entityId}-${conflict.field}`}
                  checked={resolution === 'local'}
                  onChange={() => onResolutionChange('local')}
                  className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-900">Keep Local</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`conflict-${conflict.entityId}-${conflict.field}`}
                  checked={resolution === 'remote'}
                  onChange={() => onResolutionChange('remote')}
                  className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-900">Use Remote</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
