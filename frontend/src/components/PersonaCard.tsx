import { Bell, Bot, ChevronRight, Sparkles, Trash2 } from 'lucide-react';
import type { IdentityDto } from '../types';

interface PersonaCardProps {
  persona: IdentityDto;
  skillCount: number;
  subAgentCount: number;
  callbackCount: number;
  onView: () => void;
  onDelete: () => void;
}

// Generate a consistent avatar color based on name
function getAvatarColor(name: string): string {
  const colors = [
    'from-rose-400 to-pink-500',
    'from-orange-400 to-amber-500',
    'from-emerald-400 to-teal-500',
    'from-cyan-400 to-blue-500',
    'from-violet-400 to-purple-500',
    'from-fuchsia-400 to-pink-500',
    'from-sky-400 to-indigo-500',
    'from-lime-400 to-green-500',
  ];
  const index = name.charCodeAt(0) % colors.length;
  const selectedColor = colors[index as number];
  if (selectedColor === undefined) {
    return colors[0] as string;
  }
  return selectedColor;
}

// Get initials from name
function getInitials(name: string): string {
  const parts = name.split(' ');
  let result = '';
  for (const word of parts) {
    if (word.length > 0) {
      result += word[0];
    }
  }
  return result.toUpperCase().slice(0, 2);
}

export function PersonaCard({
  persona,
  skillCount,
  subAgentCount,
  callbackCount,
  onView,
  onDelete,
}: PersonaCardProps) {
  const avatarColor = getAvatarColor(persona.name);
  const contentSlice: string = persona.content.slice(0, 120);

  return (
    <div className="card group">
      <div className="p-6">
        <div className="flex items-start gap-4 mb-4">
          {/* Avatar */}
          <div
            className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${avatarColor}
                        flex items-center justify-center text-white text-xl font-bold
                        shadow-lg group-hover:scale-105 transition-transform duration-300`}
          >
            {getInitials(persona.name)}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg text-surface-900 truncate">
              {persona.name}
            </h3>
            <p className="text-surface-500 text-sm mt-1 line-clamp-2">
              {persona.description}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="text-surface-600">
              <span className="font-semibold text-surface-900">
                {skillCount}
              </span>{' '}
              skills
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Bot className="w-4 h-4 text-primary-500" />
            <span className="text-surface-600">
              <span className="font-semibold text-surface-900">
                {subAgentCount}
              </span>{' '}
              agents
            </span>
          </div>
          {callbackCount > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <Bell className="w-4 h-4 text-purple-500" />
              <span className="text-surface-600">
                <span className="font-semibold text-surface-900">
                  {callbackCount}
                </span>{' '}
                callback{callbackCount !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Preview of content */}
        <div className="bg-surface-50 rounded-xl p-3 mb-4">
          <p className="text-surface-600 text-sm italic line-clamp-2">
            "{contentSlice}..."
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onView}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            View Profile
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
