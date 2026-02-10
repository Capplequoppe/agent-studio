/**
 * Sync Status Indicator
 *
 * Visual indicator for current sync status with color coding:
 * - Green (synced): No pending changes
 * - Yellow (out_of_sync): Changes pending
 * - Red (conflicts): Conflicts detected
 * - Gray (not_configured): Not configured
 */

import type { SyncStatus } from '../../utils/sync-status';

interface SyncStatusIndicatorProps {
  status: SyncStatus;
}

interface StatusConfig {
  color: string;
  label: string;
  icon: string;
}

const STATUS_CONFIG: Record<SyncStatus, StatusConfig> = {
  synced: {
    color: 'bg-green-500',
    label: 'Synced',
    icon: '✓',
  },
  out_of_sync: {
    color: 'bg-yellow-500',
    label: 'Out of sync',
    icon: '!',
  },
  conflicts: {
    color: 'bg-red-500',
    label: 'Conflicts',
    icon: '✗',
  },
  not_configured: {
    color: 'bg-gray-400',
    label: 'Not configured',
    icon: '○',
  },
};

/**
 * SyncStatusIndicator Component
 *
 * Displays current sync status with color-coded indicator
 */
export function SyncStatusIndicator({ status }: SyncStatusIndicatorProps) {
  const { color, label, icon } = STATUS_CONFIG[status];

  return (
    <div className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded-full ${color}`} aria-hidden="true" />
      <span className="text-sm font-medium text-gray-900">
        {icon} {label}
      </span>
    </div>
  );
}
