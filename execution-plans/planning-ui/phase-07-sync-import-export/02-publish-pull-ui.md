# Task 7.2: Publish and Pull UI

## Description

Implement UI controls for publishing local plans to remote providers (push) and pulling updates from remote providers. Include progress indicators, success/error states, and change summaries.

## Acceptance Criteria

- [ ] Create `SyncActions.tsx` component
- [ ] "Publish to Remote" button:
  - Calls `POST /api/plans/:id/sync` with action: "publish"
  - Progress indicator with steps: "Publishing epics...", "Publishing work items..."
  - Success notification with remote URL link
  - Error notification with failure details
  - Disabled if no sync configuration
- [ ] "Pull from Remote" button:
  - Calls `POST /api/plans/:id/sync` with action: "pull"
  - Progress indicator with steps: "Fetching updates...", "Applying changes..."
  - Shows changes summary: "3 epics updated, 5 work items created"
  - Opens conflict modal if conflicts detected
  - Success notification with change details
  - Error notification with failure details
- [ ] "Sync" button (publish then pull):
  - Combines publish and pull actions
  - Shows overall progress
  - Handles conflicts between actions
- [ ] Sync status indicator:
  - "Synced" (green) - no local or remote changes
  - "Out of sync" (yellow) - changes pending
  - "Conflicts" (red) - conflicts detected
- [ ] Last sync timestamp display
- [ ] Manual refresh button to check sync status
- [ ] Optimistic UI updates (remoteRef set on publish success)
- [ ] Loading states prevent duplicate sync operations
- [ ] Mobile responsive buttons and progress
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Publish and pull are the core sync operations, enabling teams to collaborate across local and remote systems. This bridges the gap between the Planning UI and external issue trackers.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Sync operations modify plan aggregate state (syncMetadata)
- **Clean Architecture**:
  - Component handles UI (presentation)
  - Sync orchestrated by backend (application layer)
  - Remote provider integration in infrastructure layer
- **Clean Code**:
  - Extract progress tracking to custom hook
  - Clear action names: "publish", "pull", "sync"
  - Single level of abstraction in sync handlers
- **SOLID**:
  - **SRP**: Component handles sync UI, backend handles sync logic
  - **OCP**: Easy to add sync actions without changing UI
  - **DIP**: Component depends on sync API interface

## Test Cases

```typescript
// Manual testing workflow - Publish
// 1. Navigate to /plans/:id/sync
// 2. Ensure sync is configured (GitLab or GitHub)
// 3. Make local changes (add epic, update work item)
// 4. Status indicator shows: "Out of sync" (yellow)
// 5. Click "Publish to Remote" button
// 6. Button disables, progress indicator appears
// 7. Progress: "Publishing epics..." (30%)
// 8. Progress: "Publishing work items..." (60%)
// 9. Progress: "Finalizing..." (100%)
// 10. Success notification: "Published to GitLab"
// 11. Link to remote milestone appears
// 12. Click link - opens GitLab in new tab
// 13. Verify changes reflected in GitLab
// 14. Status indicator updates: "Synced" (green)
// 15. Last sync timestamp updates

// Manual testing workflow - Pull
// 16. Make changes in GitLab (edit milestone title)
// 17. Return to Planning UI
// 18. Status indicator: "Out of sync" (yellow)
// 19. Click "Pull from Remote" button
// 20. Progress: "Fetching updates..." (50%)
// 21. Progress: "Applying changes..." (100%)
// 22. Success notification: "Pulled updates: 1 epic updated"
// 23. Plan title updates to match GitLab
// 24. Status indicator: "Synced" (green)

// Manual testing workflow - Sync (bidirectional)
// 25. Make local change (add work item)
// 26. Make remote change (edit milestone description in GitLab)
// 27. Click "Sync" button
// 28. Progress: "Publishing local changes..." (25%)
// 29. Progress: "Publishing complete" (50%)
// 30. Progress: "Fetching remote updates..." (75%)
// 31. Progress: "Sync complete" (100%)
// 32. Success notification: "Sync complete: 1 published, 1 pulled"
// 33. Both changes reflected in plan
// 34. Status: "Synced" (green)

// Error handling
// 35. Kill backend or remove network
// 36. Click "Publish"
// 37. Progress starts
// 38. Error notification: "Sync failed: Network error"
// 39. Status remains "Out of sync"
// 40. Restore network
// 41. Retry publish - succeeds

// Conflict detection
// 42. Edit epic title locally: "New Title A"
// 43. Edit same epic title in GitLab: "New Title B"
// 44. Click "Pull from Remote"
// 45. Progress completes
// 46. Conflict modal opens (see Task 7.3)
// 47. Status indicator: "Conflicts" (red)
```

## Additional Notes

- Implementation structure:
  ```tsx
  type SyncAction = 'publish' | 'pull' | 'sync';
  type SyncStatus = 'synced' | 'out_of_sync' | 'conflicts';

  interface SyncProgress {
    action: SyncAction;
    step: string;
    progress: number; // 0-100
  }

  function SyncActions({ planId }: Props) {
    const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);

    const { data: plan } = useQuery({
      queryKey: ['plans', planId],
      queryFn: () => api.getPlan(planId),
    });

    const syncMutation = useMutation({
      mutationFn: (action: SyncAction) =>
        api.syncPlan(planId, action, {
          onProgress: (step: string, progress: number) => {
            setSyncProgress({ action, step, progress });
          },
        }),
      onSuccess: (result, action) => {
        setSyncProgress(null);
        queryClient.invalidateQueries(['plans', planId]);

        if (result.conflicts && result.conflicts.length > 0) {
          openConflictModal(result.conflicts);
          toast.warning('Conflicts detected. Please resolve to complete sync.');
        } else {
          const message = formatSyncSuccess(action, result);
          toast.success(message);
        }
      },
      onError: (error: ApiError, action) => {
        setSyncProgress(null);
        toast.error(`Sync failed: ${error.message}`);
      },
    });

    const syncStatus = computeSyncStatus(plan);

    const handlePublish = () => {
      if (!plan?.remoteRef) {
        toast.error('Configure sync settings first');
        return;
      }
      syncMutation.mutate('publish');
    };

    const handlePull = () => {
      if (!plan?.remoteRef) {
        toast.error('Configure sync settings first');
        return;
      }
      syncMutation.mutate('pull');
    };

    const handleSync = () => {
      if (!plan?.remoteRef) {
        toast.error('Configure sync settings first');
        return;
      }
      syncMutation.mutate('sync');
    };

    const isSyncing = syncMutation.isPending;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <SyncStatusIndicator status={syncStatus} />
            {plan?.syncMetadata?.lastSyncedAt && (
              <span className="text-sm text-gray-600">
                Last synced: {formatRelativeTime(plan.syncMetadata.lastSyncedAt)}
              </span>
            )}
          </div>
          <button
            onClick={() => queryClient.invalidateQueries(['plans', planId])}
            className="text-sm"
          >
            Refresh
          </button>
        </div>

        {syncProgress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>{syncProgress.step}</span>
              <span>{syncProgress.progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${syncProgress.progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handlePublish}
            disabled={isSyncing || !plan?.remoteRef}
            className="flex-1"
          >
            Publish to Remote
          </button>
          <button
            onClick={handlePull}
            disabled={isSyncing || !plan?.remoteRef}
            className="flex-1"
          >
            Pull from Remote
          </button>
          <button
            onClick={handleSync}
            disabled={isSyncing || !plan?.remoteRef}
            className="flex-1 bg-blue-600 text-white"
          >
            Sync
          </button>
        </div>

        {plan?.remoteRef && (
          <div className="text-sm text-gray-600">
            <a
              href={getRemoteUrl(plan.remoteRef)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              View in {getProviderName(plan.remoteRef)}
            </a>
          </div>
        )}
      </div>
    );
  }

  function SyncStatusIndicator({ status }: { status: SyncStatus }) {
    const config = {
      synced: {
        color: 'bg-green-500',
        label: 'Synced',
        icon: '✓',
      },
      out_of_sync: {
        color: 'bg-yellow-500',
        label: 'Out of sync',
        icon: '!',
      },
      conflicts: {
        color: 'bg-red-500',
        label: 'Conflicts',
        icon: '✗',
      },
    };

    const { color, label, icon } = config[status];

    return (
      <div className="flex items-center gap-2">
        <span className={`w-3 h-3 rounded-full ${color}`} />
        <span className="text-sm font-medium">{icon} {label}</span>
      </div>
    );
  }

  function computeSyncStatus(plan?: Plan): SyncStatus {
    if (!plan?.syncMetadata) return 'out_of_sync';

    if (plan.syncMetadata.conflicts && plan.syncMetadata.conflicts.length > 0) {
      return 'conflicts';
    }

    const hasLocalChanges =
      plan.syncMetadata.lastModifiedLocally >
      (plan.syncMetadata.lastSyncedAt || new Date(0));

    const hasRemoteChanges =
      plan.syncMetadata.lastModifiedRemotely >
      (plan.syncMetadata.lastSyncedAt || new Date(0));

    if (hasLocalChanges || hasRemoteChanges) {
      return 'out_of_sync';
    }

    return 'synced';
  }

  function formatSyncSuccess(action: SyncAction, result: SyncResult): string {
    if (action === 'publish') {
      return `Published: ${result.publishedEpics} epics, ${result.publishedWorkItems} work items`;
    }
    if (action === 'pull') {
      return `Pulled updates: ${result.updatedEpics} epics updated, ${result.createdWorkItems} work items created`;
    }
    return `Sync complete: ${result.publishedCount} published, ${result.pulledCount} pulled`;
  }
  ```

- Backend API with progress callbacks:
  ```typescript
  // POST /api/plans/:id/sync
  interface SyncRequest {
    action: 'publish' | 'pull' | 'sync';
  }

  interface SyncResult {
    publishedEpics: number;
    publishedWorkItems: number;
    updatedEpics: number;
    updatedWorkItems: number;
    createdWorkItems: number;
    conflicts?: SyncConflict[];
    remoteUrl?: string;
  }
  ```

- Progress tracking via Server-Sent Events (SSE) or polling
- Prevent concurrent syncs (disable buttons while syncing)
- Show remote URL after first successful publish
- Consider adding "Force Push" option for overwriting remote (destructive)

## References

- Backend API: `POST /api/plans/:id/sync`
- Sync service: `src/infrastructure/planning/plan-sync.service.ts`
- Conflict resolution: See Task 7.3
