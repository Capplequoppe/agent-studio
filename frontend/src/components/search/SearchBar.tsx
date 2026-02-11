import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDebounce } from '../../hooks/useDebounce';
import { useKeyboardShortcut } from '../../hooks/useKeyboardShortcut';
import { SearchModal } from './SearchModal';

/**
 * Global search bar component
 * - Keyboard shortcut: Cmd/Ctrl+K
 * - Debounced input (300ms)
 * - Recent searches
 * - Modal overlay for results
 */
export function SearchBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const debouncedQuery = useDebounce(query, 300);

  // Register Cmd/Ctrl+K keyboard shortcut
  useKeyboardShortcut(
    {
      key: 'k',
      ctrlKey: true,
      metaKey: true, // Support both Ctrl (Windows/Linux) and Cmd (Mac)
    },
    () => {
      setIsOpen(true);
    },
    [],
  );

  const handleClose = () => {
    setIsOpen(false);
    setQuery(''); // Clear query on close
  };

  const handleQueryChange = (newQuery: string) => {
    setQuery(newQuery);
  };

  const handleResultClick = () => {
    handleClose();
  };

  return (
    <>
      {/* Search button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        aria-label="Open search"
      >
        <Search size={18} className="text-gray-500" />
        <span className="hidden md:inline text-sm text-gray-600">
          Search...
        </span>
        <kbd className="hidden md:inline px-2 py-1 text-xs bg-gray-100 border border-gray-300 rounded">
          ⌘K
        </kbd>
      </button>

      {/* Search modal */}
      {isOpen && (
        <SearchModal
          query={query}
          debouncedQuery={debouncedQuery}
          onQueryChange={handleQueryChange}
          onClose={handleClose}
          onResultClick={handleResultClick}
        />
      )}
    </>
  );
}
