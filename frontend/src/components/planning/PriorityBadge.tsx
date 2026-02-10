import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, ArrowDown, ArrowUp, Flame } from 'lucide-react';
import { WorkItemPriority } from '../../api/types';

export interface PriorityBadgeProps {
  priority: WorkItemPriority;
  size?: 'small' | 'medium' | 'large';
  showIcon?: boolean;
}

interface PriorityConfig {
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
const PRIORITY_CONFIG: Record<WorkItemPriority, PriorityConfig> = {
  [WorkItemPriority.Low]: {
    label: 'Low',
    colorClasses: 'bg-gray-100 text-gray-800',
    icon: ArrowDown,
    description: 'Low priority - can be addressed when time permits',
  },
  [WorkItemPriority.Medium]: {
    label: 'Medium',
    colorClasses: 'bg-blue-100 text-blue-800',
    icon: ArrowUp,
    description: 'Medium priority - should be completed in normal timeframe',
  },
  [WorkItemPriority.High]: {
    label: 'High',
    colorClasses: 'bg-orange-100 text-orange-800',
    icon: AlertTriangle,
    description: 'High priority - needs prompt attention',
  },
  [WorkItemPriority.Critical]: {
    label: 'Critical',
    colorClasses: 'bg-red-100 text-red-800',
    icon: Flame,
    description: 'Critical priority - requires immediate action',
  },
};

/**
 * PriorityBadge Component
 *
 * Displays work item priority with:
 * - Color-coded background (WCAG AA compliant)
 * - Icon indicator (arrow, flame, etc.)
 * - Tooltip with priority description
 * - Size variants (small, medium, large)
 * - Responsive sizing on mobile
 *
 * Follows DDD:
 * - Visualizes WorkItemPriority value object
 * - Pure presentation logic
 *
 * Follows Clean Architecture:
 * - No business logic, just visual mapping
 * - Depends on domain types (WorkItemPriority)
 *
 * Follows SOLID:
 * - SRP: Only renders priority badge
 * - OCP: Easy to add new priority types via config
 * - DIP: Depends on WorkItemPriority enum
 */
export function PriorityBadge({
  priority,
  size = 'medium',
  showIcon = true,
}: PriorityBadgeProps) {
  const config = PRIORITY_CONFIG[priority];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${config.colorClasses} ${SIZE_CLASSES[size]}`}
      title={config.description}
      aria-label={`Priority: ${config.label}`}
    >
      {showIcon && (
        <Icon className={ICON_SIZE_CLASSES[size]} aria-hidden="true" />
      )}
      {config.label}
    </span>
  );
}
