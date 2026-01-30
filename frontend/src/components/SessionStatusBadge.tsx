import { AlertCircle, Clock, Loader2, StopCircle } from 'lucide-react';
import type { SessionStatus } from '../types';

interface SessionStatusBadgeProps {
  status: SessionStatus;
}

const statusConfig: Record<
  SessionStatus,
  { icon: typeof Clock; color: string; label: string }
> = {
  pending: {
    icon: Clock,
    color: 'text-surface-600 bg-surface-100',
    label: 'Pending',
  },
  running: {
    icon: Loader2,
    color: 'text-blue-600 bg-blue-50',
    label: 'Running',
  },
  stopped: {
    icon: StopCircle,
    color: 'text-amber-600 bg-amber-50',
    label: 'Stopped',
  },
  error: {
    icon: AlertCircle,
    color: 'text-red-600 bg-red-50',
    label: 'Error',
  },
};

export function SessionStatusBadge({ status }: SessionStatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  const isAnimated = status === 'running';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.color}`}
    >
      <Icon className={`w-3 h-3 ${isAnimated ? 'animate-spin' : ''}`} />
      {config.label}
    </span>
  );
}
