import { ChevronRight, Cpu, Sparkles, Trash2, Wrench } from 'lucide-react';
import type { SkillDto } from '../types';

interface SkillCardProps {
  skill: SkillDto;
  onView: () => void;
  onDelete: () => void;
}

export function SkillCard({ skill, onView, onDelete }: SkillCardProps) {
  return (
    <div className="card group">
      <div className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500
                        flex items-center justify-center text-white
                        shadow-lg group-hover:scale-105 transition-transform duration-300"
          >
            <Sparkles className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-surface-900 truncate">
              {skill.name}
            </h3>
            <p className="text-surface-500 text-sm mt-1 line-clamp-2">
              {skill.description}
            </p>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          {skill.userInvocable && (
            <span className="badge badge-success">User Invocable</span>
          )}
          {skill.model && (
            <span className="badge badge-primary flex items-center gap-1">
              <Cpu className="w-3 h-3" />
              {skill.model.name}
            </span>
          )}
          {skill.allowedTools.length > 0 && (
            <span className="badge bg-surface-100 text-surface-600 flex items-center gap-1">
              <Wrench className="w-3 h-3" />
              {skill.allowedTools.length} tools
            </span>
          )}
        </div>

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
