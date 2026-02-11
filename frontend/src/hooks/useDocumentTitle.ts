import { useEffect, useRef } from 'react';

/**
 * Update document title hook
 *
 * Features:
 * - Updates browser tab title
 * - Automatically restores previous title on unmount
 * - Appends app name for branding
 *
 * Usage:
 * ```tsx
 * function PlanDetailPage({ plan }) {
 *   useDocumentTitle(plan.title);
 *   return <div>...</div>;
 * }
 * ```
 *
 * Follows Clean Code:
 * - Single responsibility (title management)
 * - Automatic cleanup
 * - Clear naming
 */
export function useDocumentTitle(title: string): void {
  const prevTitleRef = useRef<string>(document.title);

  useEffect(() => {
    const prevTitle = prevTitleRef.current;
    document.title = title ? `${title} - Agent Studio` : 'Agent Studio';

    return () => {
      document.title = prevTitle;
    };
  }, [title]);
}
