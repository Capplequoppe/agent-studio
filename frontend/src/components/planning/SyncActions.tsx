/**
 * Sync Actions Component
 *
 * Provides UI controls for publishing, pulling, and syncing plans with remote providers.
 * Includes progress indicators, status display, and action buttons.
 *
 * Features:
 * - Publish to Remote: Push local changes to GitLab/GitHub
 * - Pull from Remote: Fetch remote updates
 * - Sync: Bidirectional sync (publish then pull)
 * - Progress indicator with animated progress bar
 * - Sync status indicator (synced/out_of_sync/conflicts/not_configured)
 * - Last sync timestamp display
 * - Manual refresh button
 * - Link to remote provider
 */

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { cacheKeys } from '../../api/cache-keys';
import { usePlan } from '../../api/hooks/usePlans';
import {
  usePublishPlan,
  usePullPlan,
  useSyncPlan,
} from '../../api/hooks/useSync';
import type { SyncConflict } from '../../api/types/sync';
import { formatRelativeTime } from '../../utils/formatters';
import {
  computeSyncStatus,
  getProviderName,
  getProviderUrl,
} from '../../utils/sync-status';
import { parseRemoteRef } from '../../utils/sync-validation';
import { Button } from '../ui/Button';
import { ConflictResolutionModal } from './ConflictResolutionModal';
import { SyncStatusIndicator } from './SyncStatusIndicator';

interface SyncActionsProps {
  planId: string;
}

/**
 * Sync progress state
 */
interface SyncProgress {
  action: 'publish' | 'pull' | 'sync';
  step: string;
  progress: number; // 0-100
}

/**
 * Get progress steps for each action type
 */
function getProgressSteps(action: 'publish' | 'pull' | 'sync'): SyncProgress[] {
  if (action === 'publish') {
    return [
      { action, step: 'Publishing epics...', progress: 30 },
      { action, step: 'Publishing work items...', progress: 60 },
      { action, step: 'Finalizing...', progress: 100 },
    ];
  }

  if (action === 'pull') {
    return [
      { action, step: 'Fetching updates...', progress: 50 },
      { action, step: 'Applying changes...', progress: 100 },
    ];
  }

  // Sync combines both
  return [
    { action, step: 'Publishing local changes...', progress: 25 },
    { action, step: 'Publishing complete', progress: 50 },
    { action, step: 'Fetching remote updates...', progress: 75 },
    { action, step: 'Sync complete', progress: 100 },
  ];
}

/**
 * SyncActions Component
 *
 * Provides sync controls and status display
 */
export function SyncActions({ planId }: SyncActionsProps) {
  const { data: plan } = usePlan(planId);
  const publishMutation = usePublishPlan(planId);
  const pullMutation = usePullPlan(planId);
  const syncMutation = useSyncPlan(planId);
  const queryClient = useQueryClient();

  const [currentProgress, setCurrentProgress] = useState<SyncProgress | null>(
    null,
  );
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);

  // Parse remote ref to get provider and project ID
  const remoteConfig = parseRemoteRef(plan?.remoteRef);
  const isConfigured = !!remoteConfig;

  // Compute sync status
  const syncStatus = computeSyncStatus(plan);

  // Check if any sync operation is in progress
  const isSyncing =
    publishMutation.isPending ||
    pullMutation.isPending ||
    syncMutation.isPending;

  // Simulate progress animation (in real app, use SSE or polling)
  const animateProgress = (action: 'publish' | 'pull' | 'sync') => {
    const steps = getProgressSteps(action);
    let stepIndex = 0;

    const interval = setInterval(() => {
      if (stepIndex < steps.length) {
        const step = steps[stepIndex];
        if (step) {
          setCurrentProgress(step);
        }
        stepIndex++;
      } else {
        clearInterval(interval);
        setCurrentProgress(null);
      }
    }, 500);
  };

  // Handle publish
  const handlePublish = () => {
    if (!remoteConfig) return;

    animateProgress('publish');
    publishMutation.mutate({
      provider: remoteConfig.provider,
      projectId: remoteConfig.projectId,
    });
  };

  // Handle pull
  const handlePull = () => {
    if (!remoteConfig) return;

    animateProgress('pull');
    pullMutation.mutate(
      {
        provider: remoteConfig.provider,
        projectId: remoteConfig.projectId,
      },
      {
        onSuccess: (result) => {
          if (result.conflicts > 0 && result.conflictList) {
            setConflicts(result.conflictList);
            setIsConflictModalOpen(true);
          }
        },
      },
    );
  };

  // Handle sync (bidirectional)
  const handleSync = () => {
    if (!remoteConfig) return;

    animateProgress('sync');
    syncMutation.mutate(
      {
        provider: remoteConfig.provider,
        projectId: remoteConfig.projectId,
      },
      {
        onSuccess: (result) => {
          if (result.conflicts > 0 && result.conflictList) {
            setConflicts(result.conflictList);
            setIsConflictModalOpen(true);
          }
        },
      },
    );
  };

  // Handle refresh
  const handleRefresh = () => {
    queryClient.invalidateQueries({
      queryKey: cacheKeys.plans.detail(planId),
    });
  };

  // Get remote provider URL
  const remoteUrl = getProviderUrl(plan?.remoteRef);
  const providerName = getProviderName(plan?.remoteRef);

  // Handle conflict modal close
  const handleConflictModalClose = () => {
    setIsConflictModalOpen(false);
  };

  // Handle conflict resolution complete
  const handleConflictResolutionComplete = () => {
    setIsConflictModalOpen(false);
    setConflicts([]);
  };

  // Don't render if not configured
  if (!isConfigured) {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-6">
        <p className="text-center text-sm text-gray-600">
          Configure sync settings above to enable publish and pull operations.
        </p>
      </div>
    );
  }

  return (
    <>
      <ConflictResolutionModal
        planId={planId}
        conflicts={conflicts}
        isOpen={isConflictModalOpen}
        onClose={handleConflictModalClose}
        onResolve={handleConflictResolutionComplete}
      />

      <div className="space-y-6 rounded-lg border border-gray-200 bg-white p-6">
        {/* Header with Status and Timestamp */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <SyncStatusIndicator status={syncStatus} />
            {plan?.updatedAt && (
              <span className="text-sm text-gray-600">
                Last updated: {formatRelativeTime(plan.updatedAt)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isSyncing}
            className="text-sm text-blue-600 hover:underline disabled:text-gray-400 disabled:no-underline"
          >
            Refresh
          </button>
        </div>

        {/* Progress Indicator */}
        {currentProgress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm text-gray-700">
              <span>{currentProgress.step}</span>
              <span className="font-medium">{currentProgress.progress}%</span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-gray-200"
              role="progressbar"
              tabIndex={0}
              aria-valuenow={currentProgress.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Sync progress"
            >
              <div
                className="h-2 rounded-full bg-blue-600 transition-all duration-500 ease-out"
                style={{ width: `${currentProgress.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button
            type="button"
            onClick={handlePublish}
            disabled={!isConfigured || isSyncing}
            variant="secondary"
            className="w-full"
          >
            Publish to Remote
          </Button>
          <Button
            type="button"
            onClick={handlePull}
            disabled={!isConfigured || isSyncing}
            variant="secondary"
            className="w-full"
          >
            Pull from Remote
          </Button>
          <Button
            type="button"
            onClick={handleSync}
            disabled={!isConfigured || isSyncing}
            variant="primary"
            className="w-full"
          >
            Sync
          </Button>
        </div>

        {/* Remote Link */}
        {remoteUrl && (
          <div className="border-t border-gray-200 pt-4">
            <a
              href={remoteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline"
            >
              View in {providerName} →
            </a>
          </div>
        )}
      </div>
    </>
  );
}
