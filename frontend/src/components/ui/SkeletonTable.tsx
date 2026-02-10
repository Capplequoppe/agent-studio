import { Skeleton } from './Skeleton';

/**
 * Skeleton for table rows
 *
 * Displays skeleton table with header and data rows.
 * Useful for loading tabular data like work items lists.
 */
export interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export function SkeletonTable({
  rows = 5,
  columns = 4,
  className,
}: SkeletonTableProps) {
  return (
    <div className={className} aria-busy="true" aria-label="Loading table">
      <table className="w-full">
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={`skeleton-th-${i}`} className="p-2">
                <Skeleton className="h-4 w-full" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <tr key={`skeleton-row-${rowIndex}`}>
              {Array.from({ length: columns }, (_, colIndex) => (
                <td
                  key={`skeleton-cell-${rowIndex}-${colIndex}`}
                  className="p-2"
                >
                  <Skeleton className="h-4 w-full" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
