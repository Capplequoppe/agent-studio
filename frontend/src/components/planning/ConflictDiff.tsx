/**
 * ConflictDiff Component
 *
 * Displays side-by-side comparison of local and remote values for a conflict.
 * Shows differences in a clear, readable format with color-coded backgrounds.
 *
 * Features:
 * - Side-by-side layout (desktop)
 * - Stacked layout (mobile)
 * - Color-coded backgrounds (blue for local, green for remote)
 * - Pre-formatted text with word wrapping
 * - Responsive grid layout
 */

interface ConflictDiffProps {
  localValue: string;
  remoteValue: string;
}

/**
 * Display side-by-side diff of local and remote values
 */
export function ConflictDiff({
  localValue,
  remoteValue,
}: ConflictDiffProps): JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Local value */}
      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-700">
          Local Changes
        </h4>
        <div className="rounded border border-blue-300 bg-blue-50 p-3">
          <pre className="whitespace-pre-wrap break-words text-sm text-gray-900">
            {localValue}
          </pre>
        </div>
      </div>

      {/* Remote value */}
      <div>
        <h4 className="mb-2 text-sm font-semibold text-gray-700">
          Remote Changes
        </h4>
        <div className="rounded border border-green-300 bg-green-50 p-3">
          <pre className="whitespace-pre-wrap break-words text-sm text-gray-900">
            {remoteValue}
          </pre>
        </div>
      </div>
    </div>
  );
}
