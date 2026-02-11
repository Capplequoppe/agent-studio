import { FileText, FolderKanban, ListTodo } from 'lucide-react';
import type { SearchResult } from '../../api/types/search';
import { highlightMatch, truncateText } from '../../utils/highlight-text';

interface SearchResultGroupProps {
  title: string;
  results: SearchResult[];
  query: string;
  onResultClick: (
    type: 'plan' | 'epic' | 'work_item',
    planId: string,
    itemId: string,
  ) => void;
}

/**
 * Grouped search results section (Plans, Epics, or Work Items)
 */
export function SearchResultGroup({
  title,
  results,
  query,
  onResultClick,
}: SearchResultGroupProps) {
  const getIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'plan':
        return <FolderKanban size={16} className="text-primary-600" />;
      case 'epic':
        return <ListTodo size={16} className="text-accent-600" />;
      case 'work_item':
        return <FileText size={16} className="text-gray-600" />;
    }
  };

  const getTypeBadge = (type: SearchResult['type']) => {
    switch (type) {
      case 'plan':
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded">
            Plan
          </span>
        );
      case 'epic':
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-accent-100 text-accent-700 rounded">
            Epic
          </span>
        );
      case 'work_item':
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded">
            Work Item
          </span>
        );
    }
  };

  const handleClick = (result: SearchResult) => {
    const planId =
      result.type === 'plan'
        ? result.id
        : 'planId' in result
          ? result.planId
          : '';
    onResultClick(result.type, planId, result.id);
  };

  return (
    <div className="border-t">
      <div className="px-4 py-2 bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700">
          {title} ({results.length})
        </h3>
      </div>

      <div className="divide-y">
        {results.map((result) => (
          <button
            key={result.id}
            type="button"
            onClick={() => handleClick(result)}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="mt-1">{getIcon(result.type)}</div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {getTypeBadge(result.type)}
                  {'planName' in result && (
                    <span className="text-xs text-gray-500">
                      in {result.planName}
                    </span>
                  )}
                </div>

                <div className="font-medium text-gray-900 mb-1">
                  {highlightMatch(result.title, query)}
                </div>

                {result.description && (
                  <div className="text-sm text-gray-600">
                    {highlightMatch(
                      truncateText(result.description, 100),
                      query,
                    )}
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
