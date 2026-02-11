/**
 * ConflictResolutionModal Component
 *
 * Modal for resolving sync conflicts between local and remote changes.
 * Users can review conflicts side-by-side and choose resolution strategies.
 *
 * Features:
 * - Conflict count display
 * - Bulk action buttons (Resolve All as Local/Remote)
 * - Individual conflict resolution options
 * - Resolve Selected button (disabled until all conflicts resolved)
 * - Cancel button (close without resolving)
 * - Success/error notifications
 * - Loading state during resolution
 * - Scrollable conflict list
 */

import { useState } from 'react';
import { useResolveConflicts } from '../../api/hooks/useSync';
import type {
  ConflictResolution,
  ConflictResolutionMap,
  SyncConflict,
} from '../../api/types/sync';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ConflictItem } from './ConflictItem';

interface ConflictResolutionModalProps {
  planId: string;
  conflicts: SyncConflict[];
  isOpen: boolean;
  onClose: () => void;
  onResolve: () => void;
}

/**
 * Modal for resolving sync conflicts
 */
export function ConflictResolutionModal({
  planId,
  conflicts,
  isOpen,
  onClose,
  onResolve,
}: ConflictResolutionModalProps): JSX.Element {
  const [resolutions, setResolutions] = useState<
    Map<string, ConflictResolution>
  >(new Map());

  const resolveConflictsMutation = useResolveConflicts(planId);

  // Handle resolution change for a specific conflict
  const handleResolutionChange = (
    conflictKey: string,
    resolution: ConflictResolution,
  ) => {
    setResolutions((prev) => new Map(prev).set(conflictKey, resolution));
  };

  // Handle bulk resolution (all local or all remote)
  const handleResolveAll = (resolution: ConflictResolution) => {
    const allResolutions = new Map<string, ConflictResolution>();
    for (const conflict of conflicts) {
      const key = `${conflict.entityId}-${conflict.field}`;
      allResolutions.set(key, resolution);
    }
    setResolutions(allResolutions);
  };

  // Handle submit (apply resolutions)
  const handleSubmit = () => {
    // Convert Map to ConflictResolutionMap (by entityId only)
    const resolutionMap: ConflictResolutionMap = {};

    // Build resolution map directly from conflicts and resolutions
    for (const conflict of conflicts) {
      const key = `${conflict.entityId}-${conflict.field}`;
      const resolution = resolutions.get(key);
      if (resolution) {
        // Use the resolution for this entity (last one wins if multiple fields)
        resolutionMap[conflict.entityId] = resolution;
      }
    }

    resolveConflictsMutation.mutate(resolutionMap, {
      onSuccess: () => {
        setResolutions(new Map());
        onResolve();
      },
    });
  };

  // Check if all conflicts have been resolved
  const allResolved = conflicts.every((conflict) => {
    const key = `${conflict.entityId}-${conflict.field}`;
    return resolutions.has(key);
  });

  // Generate conflict count text
  const conflictCountText = `${conflicts.length} Conflict${conflicts.length !== 1 ? 's' : ''} Detected`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={conflictCountText}
      size="xl"
    >
      <div className="space-y-6">
        {/* Description */}
        <p className="text-sm text-gray-600">
          Choose how to resolve each conflict between local and remote changes.
          Expand each conflict to see the differences and select your preferred
          resolution.
        </p>

        {/* Bulk action buttons */}
        <div className="flex gap-2">
          <Button
            type="button"
            onClick={() => handleResolveAll('local')}
            variant="secondary"
            size="sm"
            disabled={resolveConflictsMutation.isPending}
          >
            Resolve All as Local
          </Button>
          <Button
            type="button"
            onClick={() => handleResolveAll('remote')}
            variant="secondary"
            size="sm"
            disabled={resolveConflictsMutation.isPending}
          >
            Resolve All as Remote
          </Button>
        </div>

        {/* Conflict list (scrollable) */}
        <div className="max-h-96 space-y-4 overflow-y-auto">
          {conflicts.map((conflict) => {
            const key = `${conflict.entityId}-${conflict.field}`;
            return (
              <ConflictItem
                key={key}
                conflict={conflict}
                resolution={resolutions.get(key)}
                onResolutionChange={(resolution) =>
                  handleResolutionChange(key, resolution)
                }
              />
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
          <Button
            type="button"
            onClick={onClose}
            variant="secondary"
            disabled={resolveConflictsMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            variant="primary"
            disabled={!allResolved || resolveConflictsMutation.isPending}
            loading={resolveConflictsMutation.isPending}
          >
            Resolve Selected
          </Button>
        </div>
      </div>
    </Modal>
  );
}
