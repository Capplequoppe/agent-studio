import { Search } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

export interface EmptySearchStateProps {
  /**
   * Search query that returned no results
   */
  query: string;
  /**
   * Handler to clear search
   */
  onClearSearch: () => void;
}

/**
 * EmptySearchState Component
 *
 * Empty state for search results when no matches are found.
 * Helps users understand why they see no results and what to do next.
 *
 * Features:
 * - Shows the query that returned no results
 * - Helpful suggestions
 * - Clear action to start over
 */
export function EmptySearchState({
  query,
  onClearSearch,
}: EmptySearchStateProps) {
  return (
    <EmptyState
      icon={Search}
      iconSize={64}
      iconColor="text-gray-400"
      title={`No results found for "${query}"`}
      message={
        <div className="space-y-2">
          <p>Try these suggestions:</p>
          <ul className="text-sm list-disc list-inside text-left">
            <li>Check your spelling</li>
            <li>Use different keywords</li>
            <li>Try more general terms</li>
            <li>Remove filters to broaden your search</li>
          </ul>
        </div>
      }
      action={{
        label: 'Clear Search',
        onClick: onClearSearch,
      }}
    />
  );
}
