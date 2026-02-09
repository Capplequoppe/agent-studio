import { Bot, ChevronRight, Cpu, ShieldCheck, Trash2 } from 'lucide-react';
import type { SubAgentDto } from '../types';

interface SubAgentCardProps {
  subAgent: SubAgentDto;
  onView: () => void;
  onDelete: () => void;
}

export function SubAgentCard({
  subAgent,
  onView,
  onDelete,
}: SubAgentCardProps) {
  return (
    <div className="card group">
      <div className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500
                        flex items-center justify-center text-white
                        shadow-lg group-hover:scale-105 transition-transform duration-300"
          >
            <Bot className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-surface-900 truncate">
              {subAgent.name}
            </h3>
            <p className="text-surface-500 text-sm mt-1 line-clamp-2">
              {subAgent.description}
            </p>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          {subAgent.model && (
            <span className="badge badge-primary flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              {subAgent.model.name}
            </span>
          )}
          {subAgent.permissionMode && (
            <span className="badge badge-accent flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              {subAgent.permissionMode}
            </span>
          )}
          {subAgent.skillRefs.length > 0 && (
            <span className="badge bg-surface-100 text-surface-600">
              {subAgent.skillRefs.length} skills
            </span>
          )}
        </div>

        {/* Tool restrictions summary */}
        {(subAgent.allowedTools.length > 0 ||
          subAgent.disallowedTools.length > 0) && (
          <div className="bg-surface-50 rounded-xl p-3 mb-4 text-sm">
            {subAgent.allowedTools.length > 0 && (
              <p className="text-emerald-600">
                <span className="font-medium">Allowed:</span>{' '}
                {subAgent.allowedTools.slice(0, 3).join(', ')}
                {subAgent.allowedTools.length > 3 && '...'}
              </p>
            )}
            {subAgent.disallowedTools.length > 0 && (
              <p className="text-red-500 mt-1">
                <span className="font-medium">Blocked:</span>{' '}
                {subAgent.disallowedTools.slice(0, 3).join(', ')}
                {subAgent.disallowedTools.length > 3 && '...'}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onView}
            className="btn-secondary flex-1 flex items-center justify-center gap-2"
          >
            Details
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-3 rounded-xl text-surface-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
