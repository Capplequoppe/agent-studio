import type { ReactNode } from 'react';

/**
 * Highlight matched text in a string
 *
 * @param text Text to search within
 * @param query Query string to highlight
 * @returns React nodes with highlighted matches
 *
 * @example
 * highlightMatch('Implement authentication', 'auth')
 * // Returns: 'Implement <mark class="bg-yellow-200">auth</mark>entication'
 */
export function highlightMatch(text: string, query: string): ReactNode {
  if (!query || !text) return text;

  // Escape special regex characters in query
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  try {
    const regex = new RegExp(`(${escapedQuery})`, 'gi');

    // Check if there's actually a match
    if (!regex.test(text)) {
      return text;
    }

    // Reset regex for split
    regex.lastIndex = 0;
    const parts = text.split(regex);

    return parts.map((part, index) => {
      const isMatch = regex.test(part);
      // Reset regex lastIndex after test
      regex.lastIndex = 0;

      if (isMatch) {
        return (
          <mark key={index} className="bg-yellow-200 font-semibold">
            {part}
          </mark>
        );
      }

      return <span key={index}>{part}</span>;
    });
  } catch (error) {
    // If regex fails (e.g., invalid pattern), return original text
    return text;
  }
}

/**
 * Truncate text to a maximum length with ellipsis
 *
 * @param text Text to truncate
 * @param maxLength Maximum length (default: 100)
 * @returns Truncated text with ellipsis
 */
export function truncateText(text: string, maxLength = 100): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
}
