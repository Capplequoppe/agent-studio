# Task 7.3: Conflict Resolution UI

## Description

Implement a conflict resolution modal that detects and displays sync conflicts between local and remote changes. Users can review conflicts side-by-side and choose resolution strategies (keep local, use remote, or cancel).

## Acceptance Criteria

- [ ] Create `ConflictResolutionModal.tsx` component
- [ ] Modal opens automatically when conflicts detected during pull/sync
- [ ] Display conflict count: "3 conflicts detected"
- [ ] List all conflicting entities:
  - Entity type (Epic, Work Item)
  - Entity title
  - Conflict type (title changed, status changed, etc.)
- [ ] For each conflict show side-by-side diff:
  - Left column: Local changes
  - Right column: Remote changes
  - Highlight differences (added/removed/changed)
- [ ] Resolution options per conflict:
  - Radio button: "Keep Local"
  - Radio button: "Use Remote"
  - Default: no selection (user must choose)
- [ ] "Resolve All as Local" button (bulk action)
- [ ] "Resolve All as Remote" button (bulk action)
- [ ] "Resolve Selected" button:
  - Disabled until all conflicts have resolution choice
  - Calls `POST /api/plans/:id/sync/resolve` with resolution map
  - Applies resolutions and completes sync
- [ ] "Cancel" button:
  - Closes modal without resolving
  - Conflicts remain in plan syncMetadata
- [ ] Success notification after resolution
- [ ] Error handling if resolution fails
- [ ] Mobile responsive (stacked layout on mobile)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Conflict resolution is essential for collaborative workflows where multiple sources of truth exist. This gives users control over how to merge divergent changes, preventing data loss.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Conflicts represent invariant violations (concurrent modifications)
- **Clean Architecture**:
  - Component handles resolution UI (presentation)
  - Resolution logic in domain layer (conflict detection)
  - Remote provider handles persistence (infrastructure)
- **Clean Code**:
  - Clear diff visualization with color coding
  - Extract diff rendering to `ConflictDiff` component
  - Descriptive resolution strategy names
- **SOLID**:
  - **SRP**: Component displays conflicts, resolution service applies choices
  - **OCP**: Easy to add new conflict types without changing modal
  - **DIP**: Component depends on conflict data interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Edit epic title locally: "Auth Epic v1"
// 2. Edit same epic title remotely in GitLab: "Auth Epic v2"
// 3. Navigate to /plans/:id/sync
// 4. Click "Pull from Remote"
// 5. Pull completes
// 6. Conflict modal opens automatically
// 7. Title: "3 Conflicts Detected"
// 8. Conflict list shows:
//    - Epic "Auth Epic" - Title changed
//    - Work Item "Login" - Status changed
//    - Work Item "Signup" - Description changed
// 9. Click first conflict to expand
// 10. Side-by-side diff shows:
//     Left (Local): "Auth Epic v1"
//     Right (Remote): "Auth Epic v2"
// 11. Changed text highlighted in yellow
// 12. Select resolution: "Use Remote"
// 13. Radio button selected
// 14. Expand second conflict (status)
// 15. Diff shows:
//     Left (Local): Status "ready"
//     Right (Remote): Status "in_progress"
// 16. Select resolution: "Keep Local"
// 17. Expand third conflict (description)
// 18. Long text diff with line-by-line comparison
// 19. Click "Resolve All as Remote" button
// 20. All radio buttons switch to "Use Remote"
// 21. Click "Resolve All as Local" button
// 22. All radio buttons switch to "Keep Local"
// 23. Manually adjust: select "Use Remote" for first conflict
// 24. "Resolve Selected" button becomes enabled
// 25. Click "Resolve Selected"
// 26. Loading spinner shows
// 27. Success notification: "Conflicts resolved"
// 28. Modal closes
// 29. Plan updates with resolved changes
// 30. Epic title: "Auth Epic v2" (remote)
// 31. Work Item status: "ready" (local)
// 32. Work Item description: remote version

// Error handling
// 33. Trigger conflicts again
// 34. Click "Resolve Selected"
// 35. Simulate API error (kill backend)
// 36. Error notification: "Failed to resolve conflicts"
// 37. Modal remains open
// 38. Conflicts still unresolved
// 39. Restore backend, retry - succeeds

// Cancel without resolving
// 40. Trigger conflicts
// 41. Click "Cancel" button
// 42. Modal closes
// 43. Navigate away and back
// 44. Sync status: "Conflicts" (red)
// 45. Click "Pull" again - modal reopens with same conflicts
```

## Additional Notes

- Implementation structure:
  ```tsx
  interface SyncConflict {
    entityType: 'epic' | 'work_item';
    entityId: string;
    entityTitle: string;
    field: string; // 'title', 'description', 'status', etc.
    localValue: string;
    remoteValue: string;
  }

  type Resolution = 'local' | 'remote';

  function ConflictResolutionModal({
    conflicts,
    isOpen,
    onClose,
    onResolve,
  }: Props) {
    const [resolutions, setResolutions] = useState<Map<string, Resolution>>(
      new Map()
    );

    const resolveConflicts = useMutation({
      mutationFn: (resolutionMap: Record<string, Resolution>) =>
        api.resolveConflicts(planId, resolutionMap),
      onSuccess: () => {
        queryClient.invalidateQueries(['plans', planId]);
        toast.success('Conflicts resolved');
        onResolve();
      },
      onError: () => {
        toast.error('Failed to resolve conflicts. Please try again.');
      },
    });

    const handleResolution = (conflictId: string, resolution: Resolution) => {
      setResolutions(prev => new Map(prev).set(conflictId, resolution));
    };

    const handleResolveAll = (resolution: Resolution) => {
      const allResolutions = new Map<string, Resolution>();
      conflicts.forEach(conflict => {
        allResolutions.set(conflict.entityId, resolution);
      });
      setResolutions(allResolutions);
    };

    const handleSubmit = () => {
      const resolutionMap: Record<string, Resolution> = {};
      resolutions.forEach((resolution, conflictId) => {
        resolutionMap[conflictId] = resolution;
      });
      resolveConflicts.mutate(resolutionMap);
    };

    const allResolved = conflicts.every(c => resolutions.has(c.entityId));

    return (
      <Modal isOpen={isOpen} onClose={onClose} size="large">
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold">
              {conflicts.length} Conflict{conflicts.length !== 1 ? 's' : ''} Detected
            </h2>
            <p className="text-sm text-gray-600">
              Choose how to resolve each conflict between local and remote changes.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handleResolveAll('local')}
              className="text-sm"
            >
              Resolve All as Local
            </button>
            <button
              onClick={() => handleResolveAll('remote')}
              className="text-sm"
            >
              Resolve All as Remote
            </button>
          </div>

          <div className="space-y-4 max-h-96 overflow-y-auto">
            {conflicts.map(conflict => (
              <ConflictItem
                key={conflict.entityId}
                conflict={conflict}
                resolution={resolutions.get(conflict.entityId)}
                onResolutionChange={res => handleResolution(conflict.entityId, res)}
              />
            ))}
          </div>

          <div className="flex gap-2 justify-end">
            <button onClick={onClose}>Cancel</button>
            <button
              onClick={handleSubmit}
              disabled={!allResolved || resolveConflicts.isPending}
              className="bg-blue-600 text-white"
            >
              {resolveConflicts.isPending ? 'Resolving...' : 'Resolve Selected'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  function ConflictItem({ conflict, resolution, onResolutionChange }: Props) {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
      <div className="border rounded-lg p-4">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <span className="font-semibold">
              {conflict.entityType === 'epic' ? 'Epic' : 'Work Item'}:
            </span>
            <span>{conflict.entityTitle}</span>
            <span className="text-sm text-gray-600">
              ({conflict.field} changed)
            </span>
          </div>
          <span>{isExpanded ? '▼' : '▶'}</span>
        </button>

        {isExpanded && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold mb-2">Local</h4>
                <div className="p-3 bg-blue-50 rounded">
                  <pre className="text-sm whitespace-pre-wrap">
                    {conflict.localValue}
                  </pre>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold mb-2">Remote</h4>
                <div className="p-3 bg-green-50 rounded">
                  <pre className="text-sm whitespace-pre-wrap">
                    {conflict.remoteValue}
                  </pre>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`conflict-${conflict.entityId}`}
                  checked={resolution === 'local'}
                  onChange={() => onResolutionChange('local')}
                />
                <span>Keep Local</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`conflict-${conflict.entityId}`}
                  checked={resolution === 'remote'}
                  onChange={() => onResolutionChange('remote')}
                />
                <span>Use Remote</span>
              </label>
            </div>
          </div>
        )}
      </div>
    );
  }
  ```

- Enhanced diff visualization with `diff` library:
  ```typescript
  import { diffWords } from 'diff';

  function DiffView({ localValue, remoteValue }: Props) {
    const diff = diffWords(localValue, remoteValue);

    return (
      <div>
        {diff.map((part, index) => {
          const color = part.added
            ? 'bg-green-200'
            : part.removed
            ? 'bg-red-200'
            : 'bg-transparent';

          return (
            <span key={index} className={color}>
              {part.value}
            </span>
          );
        })}
      </div>
    );
  }
  ```

- Backend API:
  ```typescript
  // POST /api/plans/:id/sync/resolve
  interface ResolveConflictsRequest {
    resolutions: Record<string, 'local' | 'remote'>; // entityId -> resolution
  }

  interface ResolveConflictsResponse {
    resolved: number;
    failed: number;
  }
  ```

- Consider adding three-way merge option (manual editing)
- Show timestamp of local and remote changes for context
- Conflicts persist in plan.syncMetadata.conflicts until resolved
- Closing modal without resolving leaves conflicts unresolved (can return later)

## References

- Backend API: `POST /api/plans/:id/sync/resolve`
- Conflict detection: `src/infrastructure/planning/plan-sync.service.ts`
- Diff library: https://github.com/kpdecker/jsdiff
