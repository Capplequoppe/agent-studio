import {
  Activity,
  Calendar,
  ChevronRight,
  FolderOpen,
  Square,
} from 'lucide-react';
import type { SessionDto } from '../types';
import { SessionStatusBadge } from './SessionStatusBadge';

interface SessionCardProps {
  session: SessionDto;
  onView: () => void;
  onStop?: () => void;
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

export function SessionCard({ session, onView, onStop }: SessionCardProps) {
  const canStop = session.status === 'running';

  return (
    <div className="card group">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-surface-900 truncate font-mono text-sm">
                {session.id.slice(0, 12)}...
              </h3>
              <SessionStatusBadge status={session.status} />
            </div>
            <p className="text-sm text-surface-500">Model: {session.model}</p>
          </div>
          {session.isActive && (
            <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
              <Activity className="w-3 h-3" />
              Active
            </span>
          )}
        </div>

        {/* Working Directory */}
        <div className="bg-surface-50 rounded-lg p-3 mb-3">
          <div className="flex items-center gap-2 text-surface-600 text-sm">
            <FolderOpen className="w-4 h-4 flex-shrink-0" />
            <span className="truncate font-mono text-xs">
              {session.workingDirectory}
            </span>
          </div>
        </div>

        {/* Error message if any */}
        {session.errorMessage && (
          <div className="bg-red-50 border border-red-100 rounded-lg p-3 mb-3">
            <p className="text-red-700 text-sm line-clamp-2">
              {session.errorMessage}
            </p>
          </div>
        )}

        {/* Metadata */}
        <div className="flex items-center gap-4 text-xs text-surface-500 mb-4">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Created {formatDate(session.createdAt)}</span>
          </div>
          {session.sdkSessionId && (
            <div className="flex items-center gap-1">
              <span className="font-mono text-xs">
                SDK: {session.sdkSessionId.slice(0, 8)}...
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

          {canStop && onStop && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStop();
              }}
              className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
              title="Stop session"
            >
              <Square className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
