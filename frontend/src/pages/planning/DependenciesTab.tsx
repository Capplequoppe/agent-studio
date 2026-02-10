import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDependencyGraph } from '../../api/hooks/useDependencies';
import { useEpics } from '../../api/hooks/useEpics';
import { useWorkItems } from '../../api/hooks/useWorkItems';
import type { WorkItem } from '../../api/types';
import { WorkItemStatus } from '../../api/types';
import { AddDependencyModal } from '../../components/planning/AddDependencyModal';
import type { DependencyGraphNode } from '../../components/planning/DependencyTableView';
import { DependencyTableView } from '../../components/planning/DependencyTableView';
import { RemoveDependencyModal } from '../../components/planning/RemoveDependencyModal';
import { Modal } from '../../components/ui/Modal';

/**
 * DependenciesTab - Main page for dependency visualization
 *
 * Displays dependency table view with work items and their relationships.
 *
 * Features:
 * - Fetches dependency graph data
 * - Merges work item details and epic information
 * - Opens work item detail modal on row click
 * - Add dependency modal (placeholder for Phase 6.2)
 *
 * Follows Clean Architecture:
 * - Uses API hooks (infrastructure layer)
 * - Delegates rendering to presentation components
 * - Transforms data for view layer
 *
 * Follows SOLID:
 * - SRP: Coordinates data fetching and modal state
 * - DIP: Depends on hook interfaces
 */
export function DependenciesTab() {
  const { id: planId } = useParams<{ id: string }>();
  const [selectedWorkItemId, setSelectedWorkItemId] = useState<string | null>(
    null,
  );
  const [isAddDependencyModalOpen, setIsAddDependencyModalOpen] =
    useState(false);
  const [removeDependency, setRemoveDependency] = useState<{
    fromWorkItem: WorkItem;
    toWorkItem: WorkItem;
  } | null>(null);

  // Fetch all required data
  const { data: graphData, isLoading: isGraphLoading } = useDependencyGraph(
    planId ?? '',
  );
  const { data: workItems = [], isLoading: isWorkItemsLoading } = useWorkItems(
    planId ?? '',
  );
  const { data: epics = [], isLoading: isEpicsLoading } = useEpics(
    planId ?? '',
  );

  const isLoading = isGraphLoading || isWorkItemsLoading || isEpicsLoading;

  /**
   * Transform graph data into table nodes
   * Merge graph nodes with full work item data
   */
  const nodes: DependencyGraphNode[] =
    graphData?.nodes
      .map((graphNode) => {
        // Find the full work item data
        const workItem = workItems.find((wi) => wi.id === graphNode.id);

        if (!workItem) {
          // Should not happen if data is consistent
          console.warn(`Work item not found for graph node: ${graphNode.id}`);
          return null;
        }

        // Find dependencies (work items this depends on)
        const dependencyIds =
          graphData?.edges
            .filter((edge) => edge.toId === workItem.id)
            .map((edge) => edge.fromId) ?? [];

        const dependencies = workItems.filter((wi) =>
          dependencyIds.includes(wi.id),
        );

        // Find blockers (incomplete dependencies)
        const blockers = dependencies.filter(
          (dep) => dep.status !== WorkItemStatus.Completed,
        );

        return {
          workItem,
          dependencies,
          blockers,
        };
      })
      .filter((node): node is DependencyGraphNode => node !== null) ?? [];

  /**
   * Get selected work item details
   */
  const selectedWorkItem =
    selectedWorkItemId !== null
      ? workItems.find((wi) => wi.id === selectedWorkItemId)
      : undefined;

  /**
   * Handle work item click
   */
  const handleWorkItemClick = (workItemId: string) => {
    setSelectedWorkItemId(workItemId);
  };

  /**
   * Close work item modal
   */
  const handleCloseWorkItemModal = () => {
    setSelectedWorkItemId(null);
  };

  /**
   * Handle add dependency click
   */
  const handleAddDependency = () => {
    setIsAddDependencyModalOpen(true);
  };

  /**
   * Close add dependency modal
   */
  const handleCloseAddDependencyModal = () => {
    setIsAddDependencyModalOpen(false);
  };

  /**
   * Handle remove dependency click
   */
  const handleRemoveDependency = (fromId: string, toId: string) => {
    const fromWorkItem = workItems.find((wi) => wi.id === fromId);
    const toWorkItem = workItems.find((wi) => wi.id === toId);

    if (!fromWorkItem || !toWorkItem) {
      console.error('Work items not found for dependency removal');
      return;
    }

    setRemoveDependency({ fromWorkItem, toWorkItem });
  };

  /**
   * Close remove dependency modal
   */
  const handleCloseRemoveDependencyModal = () => {
    setRemoveDependency(null);
  };

  return (
    <div>
      <DependencyTableView
        nodes={nodes}
        epics={epics}
        onWorkItemClick={handleWorkItemClick}
        onAddDependency={handleAddDependency}
        onRemoveDependency={handleRemoveDependency}
        isLoading={isLoading}
      />

      {/* Work Item Detail Modal */}
      {selectedWorkItem && (
        <Modal
          isOpen={true}
          onClose={handleCloseWorkItemModal}
          title={selectedWorkItem.title}
          size="lg"
        >
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-1">Status</h3>
              <p className="text-gray-900">{selectedWorkItem.status}</p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-1">
                Priority
              </h3>
              <p className="text-gray-900">{selectedWorkItem.priority}</p>
            </div>

            {selectedWorkItem.body && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-1">
                  Description
                </h3>
                <p className="text-gray-900 whitespace-pre-wrap">
                  {selectedWorkItem.body}
                </p>
              </div>
            )}

            {selectedWorkItem.acceptanceCriteria.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Acceptance Criteria
                </h3>
                <ul className="list-disc list-inside space-y-1">
                  {selectedWorkItem.acceptanceCriteria.map((criterion, idx) => (
                    <li key={idx} className="text-gray-900">
                      {criterion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-xs text-gray-500 border-t pt-4">
              <p>Created: {selectedWorkItem.createdAt.toLocaleString()}</p>
              <p>Updated: {selectedWorkItem.updatedAt.toLocaleString()}</p>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Dependency Modal */}
      <AddDependencyModal
        planId={planId ?? ''}
        isOpen={isAddDependencyModalOpen}
        onClose={handleCloseAddDependencyModal}
      />

      {/* Remove Dependency Modal */}
      {removeDependency && (
        <RemoveDependencyModal
          planId={planId ?? ''}
          fromWorkItem={removeDependency.fromWorkItem}
          toWorkItem={removeDependency.toWorkItem}
          isOpen={true}
          onClose={handleCloseRemoveDependencyModal}
        />
      )}
    </div>
  );
}
