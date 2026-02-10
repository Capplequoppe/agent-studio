import type { LucideIcon } from 'lucide-react';
import {
  CheckCircle,
  Circle,
  Clock,
  FileText,
  Loader,
  OctagonX,
  XCircle,
} from 'lucide-react';
import { WorkItemStatus } from '../../api/types';

export interface StatusBadgeProps {
  status: WorkItemStatus;
  size?: 'small' | 'medium' | 'large';
  showIcon?: boolean;
}

interface StatusConfig {
  label: string;
  colorClasses: string;
  icon: LucideIcon;
  description: string;
}

const SIZE_CLASSES = {
  small: 'px-2 py-0.5 text-xs',
  medium: 'px-2.5 py-0.5 text-xs',
  large: 'px-3 py-1 text-sm',
} as const;

const ICON_SIZE_CLASSES = {
  small: 'w-3 h-3',
  medium: 'w-3.5 h-3.5',
  large: 'w-4 h-4',
} as const;

// WCAG AA compliant color scheme (4.5:1 contrast ratio minimum)
const STATUS_CONFIG: Record<WorkItemStatus, StatusConfig> = {
  [WorkItemStatus.Draft]: {
    label: 'Draft',
    colorClasses: 'bg-gray-100 text-gray-800',
    icon: FileText,
    description: 'Work item is in draft state',
  },
  [WorkItemStatus.Ready]: {
    label: 'Ready',
    colorClasses: 'bg-blue-100 text-blue-800',
    icon: Circle,
    description: 'Work item is ready to be started',
  },
  [WorkItemStatus.InProgress]: {
    label: 'In Progress',
    colorClasses: 'bg-yellow-100 text-yellow-800',
    icon: Loader,
    description: 'Work item is currently being worked on',
  },
  [WorkItemStatus.Completed]: {
    label: 'Completed',
    colorClasses: 'bg-green-100 text-green-800',
    icon: CheckCircle,
    description: 'Work item has been completed successfully',
  },
  [WorkItemStatus.Failed]: {
    label: 'Failed',
    colorClasses: 'bg-red-100 text-red-800',
    icon: XCircle,
    description: 'Work item has failed',
  },
  [WorkItemStatus.Blocked]: {
    label: 'Blocked',
    colorClasses: 'bg-orange-100 text-orange-800',
    icon: OctagonX,
    description: 'Work item is blocked by dependencies or issues',
  },
  [WorkItemStatus.Cancelled]: {
    label: 'Cancelled',
    colorClasses: 'bg-gray-100 text-gray-800',
    icon: Clock,
    description: 'Work item has been cancelled',
  },
};

/**
 * StatusBadge Component
 *
 * Displays work item status with:
 * - Color-coded background (WCAG AA compliant)
 * - Optional icon indicator
 * - Tooltip with status description
 * - Size variants (small, medium, large)
 * - Responsive sizing on mobile
 *
 * Follows DDD:
 * - Visualizes WorkItemStatus value object
 * - Pure presentation logic
 *
 * Follows Clean Architecture:
 * - No business logic, just visual mapping
 * - Depends on domain types (WorkItemStatus)
 *
 * Follows SOLID:
 * - SRP: Only renders status badge
 * - OCP: Easy to add new status types via config
 * - DIP: Depends on WorkItemStatus enum
 */
export function StatusBadge({
  status,
  size = 'medium',
  showIcon = true,
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${config.colorClasses} ${SIZE_CLASSES[size]}`}
      title={config.description}
      aria-label={`Status: ${config.label}`}
    >
      {showIcon && (
        <Icon className={ICON_SIZE_CLASSES[size]} aria-hidden="true" />
      )}
      {config.label}
    </span>
  );
}
