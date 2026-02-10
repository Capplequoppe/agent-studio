import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useEpics } from '../../api/hooks/useEpics';
import { WorkItemForm, WorkItemList } from '../../components/planning';
import { Modal } from '../../components/ui/Modal';
import { validateUUIDParam } from '../../utils/validation';

/**
 * Work Items Tab Component
 *
 * Manages the work items view within a plan detail page.
 * Features:
 * - Work item list with filtering
 * - Create Work Item button
 * - Table/card view toggle
 */
export function WorkItemsTab(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const planId = validateUUIDParam(id, 'Plan ID');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Fetch epics for the plan (needed by WorkItemForm)
  const { data: epics = [] } = useEpics(planId);

  const handleCreateSuccess = () => {
    setIsCreateModalOpen(false);
  };

  const handleCreateCancel = () => {
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header with create button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Work Items</h2>

        {/* Create Work Item button */}
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium whitespace-nowrap flex items-center gap-2"
          aria-label="Create new work item"
        >
          <PlusIcon className="w-5 h-5" aria-hidden="true" />
          Create Work Item
        </button>
      </div>

      {/* Work item list */}
      <WorkItemList planId={planId} />

      {/* Create Work Item Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={handleCreateCancel}
        title="Create Work Item"
        size="lg"
      >
        <WorkItemForm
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
