import {
  ArrowUpRight,
  Bell,
  Calendar,
  ChevronRight,
  Link2,
  Play,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { IdentityDto, TaskDto } from '../types';
import { TaskStatusBadge } from './TaskStatusBadge';

interface TaskCardProps {
  task: TaskDto;
  identity: IdentityDto | undefined;
  onView: () => void;
  onStart?: () => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPriorityLabel(priority: number): string {
  if (priority >= 8) return 'High';
  if (priority <= 3) return 'Low';
  return 'Medium';
}

function getPriorityColor(priority: number): string {
  if (priority >= 8) return 'text-red-600 bg-red-50';
  if (priority <= 3) return 'text-surface-500 bg-surface-50';
  return 'text-amber-600 bg-amber-50';
}

export function TaskCard({
  task,
  identity,
  onView,
  onStart,
  onCancel,
  onDelete,
}: TaskCardProps) {
  const canStart = task.status === 'pending';
  const canCancel = task.status === 'pending' || task.status === 'in_progress';
  const canDelete = task.status === 'pending' || task.status === 'cancelled';

  return (
    <div className="card group">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-surface-900 truncate">
                {task.title}
              </h3>
              <TaskStatusBadge status={task.status} />
            </div>
            {identity && (
              <p className="text-sm text-surface-500">
                Assigned to{' '}
                <span className="font-medium text-surface-700">
                  {identity.name}
                </span>
              </p>
            )}
          </div>
          <span
            className={`px-2 py-1 rounded-md text-xs font-medium ${getPriorityColor(task.priority)}`}
          >
            {getPriorityLabel(task.priority)}
          </span>
        </div>

        {/* Prompt preview */}
        <div className="bg-surface-50 rounded-lg p-3 mb-3">
          <p className="text-surface-600 text-sm line-clamp-2">
            {task.prompt.slice(0, 150)}
            {task.prompt.length > 150 ? '...' : ''}
          </p>
        </div>

        {/* Result/Error preview */}
        {task.result && (
          <div className="bg-green-50 border border-green-100 rounded-lg p-3 mb-3">
            <p className="text-green-700 text-sm line-clamp-2">{task.result}</p>
          </div>
        )}
        {task.error && (
          <div className="bg-red-50 border border-red-100 rounded-lg p-3 mb-3">
            <p className="text-red-700 text-sm line-clamp-2">{task.error}</p>
          </div>
        )}

        {/* Chain indicator */}
        {task.sourceTaskId && (
          <div className="flex items-center gap-2 text-xs text-purple-600 bg-purple-50 rounded-lg px-2 py-1 mb-3">
            <Link2 className="w-3.5 h-3.5" />
            <span>
              Chain depth: {task.chainDepth} • From:{' '}
              <span className="font-mono">
                {task.sourceTaskId.slice(0, 8)}...
              </span>
            </span>
          </div>
        )}

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-surface-500 mb-4">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Created {formatDate(task.createdAt)}</span>
          </div>
          {task.startedAt && (
            <div className="flex items-center gap-1">
              <Play className="w-3.5 h-3.5" />
              <span>Started {formatDate(task.startedAt)}</span>
            </div>
          )}
          {task.sessionRef && (
            <div className="flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span className="font-mono text-xs">
                {task.sessionRef.slice(0, 8)}...
              </span>
            </div>
          )}
          {task.callbacks.length > 0 && (
            <div className="flex items-center gap-1 text-purple-600">
              <Bell className="w-3.5 h-3.5" />
              <span>
                {task.callbacks.length} callback
                {task.callbacks.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onView}
            className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm py-2"
          >
            View Details
            <ChevronRight className="w-4 h-4" />
          </button>

          {canStart && onStart && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStart();
              }}
              className="p-2 rounded-lg text-green-600 hover:bg-green-50 transition-colors"
              title="Start task"
            >
              <Play className="w-5 h-5" />
            </button>
          )}

          {canCancel && onCancel && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCancel();
              }}
              className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
              title="Cancel task"
            >
              <XCircle className="w-5 h-5" />
            </button>
          )}

          {canDelete && onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-2 rounded-lg text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Delete task"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
