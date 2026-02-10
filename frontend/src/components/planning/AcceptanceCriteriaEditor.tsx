import { useRef, useState } from 'react';

export interface AcceptanceCriteriaEditorProps {
  criteria: string[];
  onChange: (criteria: string[]) => void;
  disabled?: boolean;
  error?: string;
}

/**
 * Acceptance Criteria Editor Component
 *
 * Features:
 * - Add/remove criteria items dynamically
 * - Input validation (no empty items)
 * - Keyboard shortcuts (Enter to add)
 * - Accessibility (ARIA labels)
 * - Reordering not implemented (future enhancement: drag-and-drop)
 *
 * Follows SOLID principles:
 * - SRP: Only handles acceptance criteria editing
 * - OCP: Easy to extend with drag-and-drop reordering
 * - ISP: Minimal interface (criteria, onChange)
 */
export function AcceptanceCriteriaEditor({
  criteria,
  onChange,
  disabled = false,
  error,
}: AcceptanceCriteriaEditorProps) {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAddCriterion = () => {
    const trimmedValue = inputValue.trim();
    if (trimmedValue) {
      onChange([...criteria, trimmedValue]);
      setInputValue('');
      inputRef.current?.focus();
    }
  };

  const handleRemoveCriterion = (index: number) => {
    onChange(criteria.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCriterion();
    }
  };

  return (
    <div>
      <label
        htmlFor="acceptance-criteria"
        className="block text-sm font-medium text-gray-700 mb-1"
      >
        Acceptance Criteria{' '}
        <span className="text-red-600" aria-label="required">
          *
        </span>
      </label>

      {/* Existing Criteria List */}
      {criteria.length > 0 && (
        <ul className="mb-3 space-y-2" aria-label="Acceptance criteria list">
          {criteria.map((criterion, index) => (
            <li
              key={`${criterion}-${index}`}
              className="flex items-start gap-2 p-2 bg-gray-50 border border-gray-200 rounded-md"
            >
              <span className="flex-shrink-0 mt-0.5 w-5 h-5 flex items-center justify-center text-xs font-medium text-gray-600 bg-gray-200 rounded-full">
                {index + 1}
              </span>
              <span className="flex-1 text-sm text-gray-700">{criterion}</span>
              <button
                type="button"
                onClick={() => handleRemoveCriterion(index)}
                disabled={disabled}
                className="flex-shrink-0 text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label={`Remove criterion ${index + 1}`}
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <title>Remove</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Add New Criterion Input */}
      <div className="flex gap-2">
        <input
          id="acceptance-criteria"
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={`flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
            error
              ? 'border-red-500 focus:ring-red-500'
              : 'border-gray-300 focus:ring-blue-500'
          } disabled:bg-gray-100 disabled:cursor-not-allowed`}
          placeholder="Enter acceptance criterion and press Enter or click Add"
          aria-invalid={!!error}
          aria-describedby={
            error ? 'criteria-error criteria-help' : 'criteria-help'
          }
        />
        <button
          type="button"
          onClick={handleAddCriterion}
          disabled={disabled || !inputValue.trim()}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Add criterion"
        >
          Add
        </button>
      </div>

      {/* Help Text */}
      <p id="criteria-help" className="mt-1 text-xs text-gray-500">
        {criteria.length === 0
          ? 'Add at least one acceptance criterion'
          : `${criteria.length} ${criteria.length === 1 ? 'criterion' : 'criteria'} added`}
      </p>

      {/* Error Message */}
      {error && (
        <div
          id="criteria-error"
          role="alert"
          className="mt-1 text-sm text-red-600"
        >
          {error}
        </div>
      )}
    </div>
  );
}
