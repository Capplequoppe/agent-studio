# Task 3.3: Update Remote Provider Sync for Dependencies

## Status
✅ **Completed** - 2026-02-09 (Commit: db403d0)

## Description

Enhance the remote provider synchronization to handle dependency relationships when syncing work items to external issue trackers (GitLab, GitHub). Map dependencies to native issue blocking features and sync blocked status.

## Acceptance Criteria

- [ ] PlanSyncService updated to sync dependencies during publish
  - Create/update issue blocking relationships on remote provider
  - Use native blocking features (GitLab: blocked_by, GitHub: task lists or labels)
  - Handle validation errors if remote provider rejects invalid dependencies
- [ ] PlanSyncService updated to pull dependencies during sync
  - Detect blocking relationships from remote issues
  - Map to local Dependency entities
  - Preserve local dependencies not present remotely
- [ ] Blocked status synced via labels or issue fields
  - Add "blocked" label to issues with incomplete blockers
  - Remove "blocked" label when all blockers completed
  - Use Plan.isWorkItemBlocked() for status determination
- [ ] Conflict detection for dependency changes
  - Detect when dependencies changed both locally and remotely
  - Mark as conflict requiring manual resolution
  - Log conflicts with details
- [ ] Error handling for circular dependencies on remote
  - Remote providers may reject circular dependencies
  - Log error and continue with other work items
- [ ] All sync operations tested with mocked remote providers
- [ ] Integration test validates dependency sync round-trip

## Test Cases

### Test: Publish dependencies to remote
1. **Given** work item B depends on work item A locally
   - **When** publishing to remote provider
   - **Then** remote issue B marked as blocked by issue A

2. **Given** work item has no dependencies locally
   - **When** publishing to remote provider
   - **Then** remote issue has no blocking relationships

3. **Given** remote provider rejects circular dependency
   - **When** publishing circular dependency
   - **Then** logs error and continues with other items

### Test: Pull dependencies from remote
1. **Given** remote issue B blocked by remote issue A
   - **When** pulling from remote provider
   - **Then** local work item B depends on work item A

2. **Given** remote issue has no blockers
   - **When** pulling from remote provider
   - **Then** local work item has no dependencies (if also no local dependencies)

3. **Given** dependency exists locally but not remotely
   - **When** pulling from remote provider
   - **Then** local dependency is preserved

### Test: Sync blocked status
1. **Given** work item B depends on incomplete work item A
   - **When** publishing to remote provider
   - **Then** remote issue B has "blocked" label

2. **Given** work item has no incomplete blockers
   - **When** publishing to remote provider
   - **Then** remote issue has no "blocked" label

### Test: Conflict detection
1. **Given** dependency changed both locally and remotely since last sync
   - **When** pulling from remote provider
   - **Then** conflict detected and logged

## Files to Modify

- `/src/infrastructure/planning/services/plan-sync.service.ts`
- `/src/infrastructure/planning/services/plan-sync.service.test.ts`
- `/src/infrastructure/planning/remote-providers/gitlab-provider.ts` (if implementing blocking)
- `/src/infrastructure/planning/remote-providers/github-provider.ts` (if implementing blocking)

## Additional Notes

- GitLab API supports issue links with type "blocks"/"is_blocked_by"
- GitHub API uses task lists in issue body or "blocked" labels (no native blocking)
- Publish dependencies during publish phase (after work items published)
- Pull dependencies during pull phase (after work items pulled)
- Use WorkItem remote refs to map between local and remote IDs
- Blocked label approach is simplest cross-provider solution
- Circular dependencies may be rejected by remote provider (non-fatal error)
- Use Plan.isWorkItemBlocked() to calculate blocked status before publish
- Dependency sync is best-effort (some providers may not support blocking)
- Log unsupported operations but don't fail sync

## How This Contributes to the Overall Plan

This sync enhancement:
- Keeps dependency tracking in sync with remote issue trackers
- Enables teams using GitLab/GitHub to see blocking relationships
- Prevents starting blocked work items on remote systems
- Maintains consistency between local plans and remote projects

Without this, dependencies would only exist locally and not be visible to team members using remote issue trackers.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Anti-Corruption Layer**: Sync service translates between domain and remote provider models
- **Domain Protection**: Domain validation rules applied before sync

### Clean Architecture
- **Infrastructure Layer**: Remote provider sync is infrastructure concern
- **Dependency Flow**: Infrastructure depends on domain, not vice versa
- **Resilience**: Failures in sync don't corrupt domain state

### Clean Code
- **Error Handling**: Graceful degradation for unsupported features
- **Logging**: Clear messages for debugging sync issues
- **Separation of Concerns**: Sync logic separate from domain logic

### SOLID Principles
- **Single Responsibility**: Each sync phase has focused responsibility
- **Open/Closed**: New provider features can be added without modifying core sync logic
- **Dependency Inversion**: Sync service depends on domain abstractions (Plan aggregate)
