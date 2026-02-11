import { useNavigate } from 'react-router-dom';

/**
 * EmptyPlansState - Empty state when no plans exist
 *
 * Displays friendly message and call-to-action button to create first plan.
 */
export function EmptyPlansState() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="text-6xl mb-4" role="img" aria-label="Clipboard icon">
        📋
      </div>
      <h3 className="text-xl font-semibold mb-2">No plans yet</h3>
      <p className="text-gray-600 mb-6">Start planning your next project!</p>
      <button
        type="button"
        onClick={() => navigate('/plans/new')}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
      >
        Create Plan
      </button>
    </div>
  );
}
