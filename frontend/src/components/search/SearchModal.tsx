import { Clock, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSearch } from '../../api/hooks/useSearch';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from '../../utils/recent-searches';
import { LoadingSpinner } from '../LoadingSpinner';
import { EmptySearchResults } from './EmptySearchResults';
import { SearchResultGroup } from './SearchResultGroup';

interface SearchModalProps {
  query: string;
  debouncedQuery: string;
  onQueryChange: (query: string) => void;
  onClose: () => void;
  onResultClick: () => void;
}

/**
 * Search modal overlay with input, results, and recent searches
 */
export function SearchModal({
  query,
  debouncedQuery,
  onQueryChange,
  onClose,
  onResultClick,
}: SearchModalProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const { data: results, isLoading } = useSearch(debouncedQuery);

  // Load recent searches on mount
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  // Auto-focus input when modal opens
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (query) {
          onQueryChange('');
        } else {
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [query, onQueryChange, onClose]);

  const handleResultNavigation = (
    type: 'plan' | 'epic' | 'work_item',
    planId: string,
    itemId: string,
  ) => {
    // Save search to recent searches
    if (debouncedQuery) {
      addRecentSearch(debouncedQuery);
    }

    // Navigate to appropriate page
    if (type === 'plan') {
      navigate(`/plans/${itemId}`);
    } else if (type === 'epic') {
      navigate(`/plans/${planId}?epic=${itemId}`);
    } else if (type === 'work_item') {
      navigate(`/plans/${planId}/work-items?item=${itemId}`);
    }

    onResultClick();
  };

  const handleRecentSearchClick = (recentQuery: string) => {
    onQueryChange(recentQuery);
  };

  const handleClearRecent = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  const hasResults =
    results &&
    (results.plans.length > 0 ||
      results.epics.length > 0 ||
      results.workItems.length > 0);

  const showEmptyState = !isLoading && debouncedQuery && !hasResults;
  const showRecentSearches = !query && recentSearches.length > 0;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-20 z-50"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      // biome-ignore lint/a11y/useSemanticElements: Modal overlay pattern, native dialog has browser compatibility issues
      role="dialog"
      aria-modal="true"
      aria-label="Search dialog"
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[600px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="p-4 border-b">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search plans, epics, work items..."
              className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              aria-label="Search input"
            />
            {query && (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Results area */}
        <div className="overflow-y-auto max-h-[500px]">
          {/* Recent searches */}
          {showRecentSearches && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-gray-600">
                  Recent Searches
                </h3>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  Clear
                </button>
              </div>
              <div className="space-y-1">
                {recentSearches.map((search, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleRecentSearchClick(search)}
                    className="w-full text-left px-3 py-2 rounded hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Clock size={14} className="text-gray-400" />
                    <span className="text-sm">{search}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Loading state */}
          {isLoading && debouncedQuery && (
            <div className="flex items-center justify-center p-8">
              <LoadingSpinner message="Searching..." />
            </div>
          )}

          {/* Empty state */}
          {showEmptyState && <EmptySearchResults query={debouncedQuery} />}

          {/* Results */}
          {hasResults && (
            <>
              {results.plans.length > 0 && (
                <SearchResultGroup
                  title="Plans"
                  results={results.plans}
                  query={debouncedQuery}
                  onResultClick={handleResultNavigation}
                />
              )}

              {results.epics.length > 0 && (
                <SearchResultGroup
                  title="Epics"
                  results={results.epics}
                  query={debouncedQuery}
                  onResultClick={handleResultNavigation}
                />
              )}

              {results.workItems.length > 0 && (
                <SearchResultGroup
                  title="Work Items"
                  results={results.workItems}
                  query={debouncedQuery}
                  onResultClick={handleResultNavigation}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
