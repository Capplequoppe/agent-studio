import { ListIcon, NetworkIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useEpics } from '../../api/hooks/useEpics';
import { EpicForm, EpicHierarchy, EpicList } from '../../components/planning';
import { Modal } from '../../components/ui/Modal';
import { validateUUIDParam } from '../../utils/validation';

/**
 * Epics Tab Component
 *
 * Manages the epics view within a plan detail page.
 * Features:
 * - View switcher (List / Hierarchy)
 * - Create Epic button
 * - Epic list with reordering
 * - Hierarchical tree view
 */

type ViewMode = 'list' | 'hierarchy';

export function EpicsTab(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const planId = validateUUIDParam(id, 'Plan ID');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Fetch epics for the plan (needed by EpicForm)
  const { data: epics = [] } = useEpics(planId);

  const handleCreateSuccess = () => {
    setIsCreateModalOpen(false);
  };

  const handleCreateCancel = () => {
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header with view switcher and create button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Epics</h2>

        <div className="flex items-center gap-4">
          {/* View switcher */}
          <fieldset className="flex items-center bg-gray-100 rounded-md p-1">
            <legend className="sr-only">View mode</legend>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors flex items-center gap-2 ${
                viewMode === 'list'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
            >
              <ListIcon className="w-4 h-4" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('hierarchy')}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors flex items-center gap-2 ${
                viewMode === 'hierarchy'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              aria-pressed={viewMode === 'hierarchy'}
              aria-label="Hierarchy view"
            >
              <NetworkIcon className="w-4 h-4" aria-hidden="true" />
              Hierarchy
            </button>
          </fieldset>

          {/* Create Epic button */}
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium whitespace-nowrap flex items-center gap-2"
            aria-label="Create new epic"
          >
            <PlusIcon className="w-5 h-5" aria-hidden="true" />
            Create Epic
          </button>
        </div>
      </div>

      {/* View content */}
      <div className="mt-6">
        {viewMode === 'list' ? (
          <EpicList planId={planId} />
        ) : (
          <EpicHierarchy planId={planId} />
        )}
      </div>

      {/* Create Epic Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={handleCreateCancel}
        title="Create Epic"
        size="lg"
      >
        <EpicForm
          mode="create"
          planId={planId}
          availableEpics={epics}
          onSuccess={handleCreateSuccess}
          onCancel={handleCreateCancel}
        />
      </Modal>
    </div>
  );
}
