import { SearchX } from 'lucide-react';

interface EmptySearchResultsProps {
  query: string;
}

/**
 * Empty state for search results
 */
export function EmptySearchResults({ query }: EmptySearchResultsProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <SearchX size={48} className="text-gray-400 mb-4" />
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        No results found for "{query}"
      </h3>
      <p className="text-sm text-gray-600">
        Try different keywords or check your spelling
      </p>
    </div>
  );
}
