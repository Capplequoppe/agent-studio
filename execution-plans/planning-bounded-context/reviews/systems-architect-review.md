# Systems Architect Review: Planning Bounded Context

## Executive Summary

The execution plan is structurally sound, demonstrates strong adherence to DDD and Clean Architecture principles, and correctly mirrors the established codebase patterns. However, there are several architectural concerns that, if unaddressed, will cause problems during implementation: the Plan aggregate is oversized and will become a scalability and concurrency bottleneck; the cross-context bridge creates a tight implicit coupling that risks data inconsistency; and the SyncMetadata conflict detection logic has edge cases that are not specified. The plan would benefit from 8-10 targeted refinements before implementation begins.

## Plan-Level Findings

### Finding P-1: Plan Aggregate Is Too Large -- Single Aggregate Anti-Pattern

- **Severity**: major
- **Description**: The Plan aggregate root owns all Epics, WorkItems, and Dependencies. Every mutation -- even updating a single WorkItem's title -- requires loading the entire Plan aggregate (with all epics, work items, and dependencies), modifying it, and saving it back. With the JSON file-based repository, this means serializing/deserializing the entire plan on every operation. For plans with 50+ work items across 11 epics (which is exactly the structure described in this repository's own execution-plans), this will cause performance degradation and is a concurrency hazard if two operations try to modify different work items simultaneously.
- **Recommendation**: This is an acceptable trade-off for the current JSON-file persistence model (which already loads full files). However, the plan should explicitly document this trade-off and note that if persistence migrates to a database, the aggregate boundary should be revisited. Consider adding a `version` field check (optimistic concurrency) in the repository `save()` method to detect concurrent modification. The `AggregateRoot` base class already has a `version` property -- the plan should specify that the Plan aggregate increments its version on every mutation and that the repository rejects stale writes.

### Finding P-2: Missing Optimistic Concurrency Control

- **Severity**: major
- **Description**: The `AggregateRoot` base class provides a `version` property, but neither the Plan aggregate's mutation methods nor the repository are specified to use it. The bridge pattern creates an asynchronous event flow where a `TaskCompletedEvent` can arrive and trigger a Plan modification while a user is simultaneously modifying the same Plan via the API. Without version checking, the last write wins silently, potentially overwriting concurrent changes.
- **Recommendation**: Task 2.3 (Plan aggregate) should specify that every mutation method increments the version. Task 4.3 (PlanJsonRepository) should specify a version check in `save()` that rejects writes when the persisted version does not match the aggregate's expected version. This is consistent with the existing `AggregateRoot` design intent.

### Finding P-3: Cross-Context Coupling via Domain Import

- **Severity**: major
- **Description**: The Planning domain imports `TaskId` from the Task domain (in WorkItem entity, PlanRepository, and WorkItemTaskBridge). This creates a compile-time dependency between two bounded contexts at the domain layer, violating the principle that bounded contexts should be autonomous. If the Task domain's `TaskId` changes, the Planning domain breaks.
- **Recommendation**: The Planning domain should define its own `TaskRef` value object (a simple string wrapper) rather than importing `TaskId` directly. The bridge layer (infrastructure) is the correct place to perform the translation between `TaskRef` and `TaskId`. This maintains domain autonomy. Similarly, `IdentityId` in the bridge interface (Task 3.1) should be treated as an opaque reference at the Planning domain boundary.

### Finding P-4: No Application Layer Directory Exists in Codebase

- **Severity**: minor
- **Description**: Phase 3 places interfaces in `src/application/planning/`. The existing codebase already has `src/application/` with `deploy/`, `session/`, `task/`, and `callback/` subdirectories, so this is consistent. However, the plan does not mention updating `src/application/index.ts` (the existing barrel file) to re-export the new planning module.
- **Recommendation**: Task 3.6 should include updating `src/application/index.ts` to export from `./planning/index.js`.

### Finding P-5: Domain Events Carry Full Task Object -- Information Leakage

- **Severity**: minor
- **Description**: The existing `TaskCompletedEvent` and `TaskFailedEvent` carry the full `Task` aggregate object. The PlanningEventListener (Task 5.3) will receive these events and extract the `task.id` to pass to the bridge. This means the Planning infrastructure layer has access to the full Task domain object, which is an unnecessary coupling. If the Task aggregate's shape changes, the Planning listener could be affected.
- **Recommendation**: The PlanningEventListener should only access `event.task.id`, `event.result`, and `event.error` from the event payload. The task specification for 5.3 should explicitly note this constraint and recommend typing the event handler parameter narrowly (e.g., `Pick<TaskCompletedEvent, 'task'> & { task: { id: TaskId } }`) or simply documenting that the listener must not access other Task properties.

### Finding P-6: Markdown Storage and JSON Repository Are Parallel Persistence -- Potential Drift

- **Severity**: major
- **Description**: The plan introduces two independent persistence mechanisms: `PlanJsonRepository` (Phase 4) for the primary data store and `MarkdownPlanStorage` (Phase 6) for local file export/import. There is no specification for how these stay in sync. If a plan is modified via the API (which goes through the JSON repository), the markdown files become stale. If markdown files are edited manually and imported, the JSON repository becomes stale.
- **Recommendation**: The plan should clarify that markdown storage is an explicit import/export operation (not a live mirror). The orchestrator should not automatically sync to markdown on every mutation. If the intent is to keep them in sync, that should be a separate explicit design decision with clear precedence rules. Task 5.4 (PlanOrchestratorServiceImpl) should document whether `save` operations also write to markdown, or whether markdown is only updated via explicit API calls.

### Finding P-7: No Error Domain Types for Planning-Specific Errors

- **Severity**: minor
- **Description**: The plan uses the existing `DomainError` hierarchy (BusinessRuleError, ValidationError, etc.) but does not define any Planning-specific error types. Errors like "CircularDependencyError", "EpicHasWorkItemsError", "WorkItemNotInExpectedStatusError" would provide much better diagnostics than generic BusinessRuleError instances. The existing codebase has specific error subclasses (InvalidIdError, DuplicateEntryError, etc.).
- **Recommendation**: Phase 2 should include a task (or expand Task 2.3) to define Planning-specific error types in `src/domain/planning/errors/`. At minimum: `CircularDependencyError`, `EpicNotEmptyError`, `InvalidStatusTransitionError`, `EpicNotFoundError`, `WorkItemNotFoundError`. These improve API error responses and debugging.

### Finding P-8: RemoteRef Provider Type Is Hardcoded to Two Values

- **Severity**: suggestion
- **Description**: `RemoteProviderType` is defined as `'gitlab' | 'github'`. While the plan mentions OCP (Open-Closed Principle) for adding new providers, the union type requires code changes to add a new provider. This is a minor inconsistency with the stated design goal.
- **Recommendation**: Consider making `RemoteProviderType` a validated string (rather than a strict union) at the domain level, with the validation of supported providers happening at the registry level. This way, adding a new provider (e.g., Jira, Azure DevOps) only requires registering a new implementation without touching domain types.

### Finding P-9: PlanningModule Imports TaskModule but Event Flow Direction Is Reversed

- **Severity**: minor
- **Description**: Task 9.1 specifies that `PlanningModule` imports `TaskModule` (for `TASK_EXECUTOR_SERVICE`). However, the actual event flow has the TaskCompletionDetector (in TaskModule) emitting events that PlanningEventListener (in PlanningModule) listens to. This creates a bidirectional dependency at the module level: PlanningModule depends on TaskModule for the bridge, and TaskModule's events are consumed by PlanningModule. NestJS handles this via EventEmitter2 (decoupled), but the import dependency is one-directional. This is architecturally correct but should be documented.
- **Recommendation**: Task 9.1 should explicitly document that the dependency is: PlanningModule --imports--> TaskModule (for service access), while the reverse direction (Task events --> Planning) is handled via EventEmitter2 (no module import needed). This prevents future developers from adding a circular module import.

### Finding P-10: Missing `StartWorkItemRequestDto` Body for Identity Selection

- **Severity**: minor
- **Description**: Task 10.5 specifies `POST /plans/:planId/work-items/:workItemId/start` with `(body: identityId)`. The bridge needs an `identityId` to create a Task. However, Task 10.1 (Planning DTOs) does not list a `StartWorkItemRequestDto` -- only `AddWorkItemRequestDto`, `UpdateWorkItemRequestDto`, etc.
- **Recommendation**: Task 10.1 should explicitly include `StartWorkItemRequestDto` with an `identityId` field.

### Finding P-11: No Specification for Handling Orphaned Tasks

- **Severity**: minor
- **Description**: When a WorkItem is started, the bridge creates a Task and links it. If the Plan is deleted while the Task is running, the TaskCompletedEvent will arrive but `findByWorkItemTaskRef` will return null. The plan mentions "graceful error handling" but does not specify what happens to the orphaned Task. Should it be cancelled? Ignored? Logged?
- **Recommendation**: Task 5.2 (WorkItemTaskBridgeImpl) should specify the behavior: when `handleTaskCompleted` or `handleTaskFailed` cannot find a matching Plan/WorkItem, it should log a warning and return silently (do not throw). Optionally, it could cancel the orphaned Task.

### Finding P-12: Dependency Value Object Uses Raw Strings Instead of WorkItemId

- **Severity**: minor
- **Description**: Task 1.10 specifies `Dependency` with properties `fromId` (string) and `toId` (string). The `create()` method accepts `WorkItemId` typed parameters, but the stored props are raw strings. This loses type safety within the value object and means `equalsCore` will do string comparison rather than leveraging `WorkItemId.equals()`.
- **Recommendation**: Store `fromId` and `toId` as `string` in the value object props (since ValueObject uses JSON serialization for equality), but ensure the `create()` factory extracts `.value` from the WorkItemId parameters. Alternatively, provide typed accessor methods (`fromWorkItemId(): WorkItemId`, `toWorkItemId(): WorkItemId`) for when consumers need typed access. The current spec is workable but should be explicit about the string extraction.

### Finding P-13: Aggregate Size Concern for findByWorkItemTaskRef

- **Severity**: minor
- **Description**: `PlanRepository.findByWorkItemTaskRef(taskId)` requires scanning all plans and all their work items to find a match. With the `BaseJsonRepository` pattern, this means loading every plan's full data into memory. As the number of plans grows, this becomes O(n*m) where n is plans and m is work items per plan.
- **Recommendation**: For the JSON-file repository, this is acceptable at small scale. The plan should note that if performance becomes an issue, an in-memory index (Map<TaskId, PlanId>) should be maintained by the repository. Task 4.3 should mention this as a future optimization path.

### Finding P-14: SyncMetadata Date Comparison Edge Cases

- **Severity**: minor
- **Description**: SyncMetadata computes `hasLocalChanges` as "locally modified after last sync (or never synced but locally modified)". The comparison `lastModifiedLocally > lastSyncedAt` is sensitive to clock precision. If a modification and sync happen within the same millisecond, the comparison could incorrectly report no changes. Additionally, the `markLocallyModified()` method uses `new Date()` which means it cannot be deterministically tested.
- **Recommendation**: Task 1.9 should specify that `markLocallyModified()` and `markSynced()` accept an optional `timestamp: Date` parameter (defaulting to `new Date()`) for testability. The comparison should use `>=` rather than `>` to handle same-millisecond edge cases, or the plan should document the chosen comparison semantics explicitly.

### Finding P-15: No domain/planning/index.ts Barrel File Specified

- **Severity**: minor
- **Description**: Every existing domain module has an `index.ts` barrel file (e.g., `src/domain/task/index.ts`, `src/domain/identity/index.ts`). The plan creates `src/domain/planning/value-objects/index.ts` (Task 1.11) and `src/domain/planning/events/index.ts` (Task 2.6) but does not specify a top-level `src/domain/planning/index.ts` that re-exports entities, aggregate, factory, repository, events, and value objects.
- **Recommendation**: Add a task (or expand Task 2.7) to create `src/domain/planning/index.ts` barrel file. Also add a corresponding entry in `src/domain/index.ts` to export from `./planning/index.js`.

## Phase-by-Phase Review

### Phase 1: Domain Value Objects

#### 01-plan-id.md: PlanId Value Object
- **Status**: pass
- **Notes**: Follows established EntityId pattern exactly. Well-specified acceptance criteria and test cases.

#### 02-epic-id.md: EpicId Value Object
- **Status**: pass
- **Notes**: Consistent with PlanId pattern.

#### 03-work-item-id.md: WorkItemId Value Object
- **Status**: pass
- **Notes**: Consistent with PlanId pattern.

#### 04-work-item-status.md: WorkItemStatus Value Object
- **Status**: findings
- **Findings**:
  - The state machine diagram shows `draft -> blocked` is not allowed, but the text says `canBlock` applies to `draft/ready`. The diagram does not show a direct `draft -> blocked` arrow -- only `ready -> blocked`. This is contradictory. **Severity: minor.** Clarify whether draft items can be blocked.
  - The state machine does not show `in_progress -> cancelled` as an explicit arrow but the text says `canCancel` applies to "non-terminal" states (which includes `in_progress`). The diagram should be updated to show this. **Severity: minor.**
  - Missing test case: transition from `blocked -> cancelled`. If `canCancel` applies to all non-terminal states, blocked items should be cancellable.

#### 05-epic-status.md: EpicStatus Value Object
- **Status**: pass
- **Notes**: Clean state machine. Simple and correct.

#### 06-work-item-priority.md: WorkItemPriority Value Object
- **Status**: pass
- **Notes**: Straightforward enumeration value object. `default()` returning `medium` is a good design choice.

#### 07-plan-title.md: PlanTitle Value Object
- **Status**: findings
- **Findings**:
  - The acceptance criteria reference `InvalidLengthError` but do not mention whether `PlanTitle` should also be usable for Epic titles and WorkItem titles (they all use `PlanTitle` per the entity specs). If so, the name "PlanTitle" is misleading -- consider renaming to `PlanningTitle` or documenting that it is shared. **Severity: suggestion.**

#### 08-remote-ref.md: RemoteRef Value Object
- **Status**: findings
- **Findings**:
  - The `url` field is specified as optional string but there is no URL format validation. A malformed URL could propagate to the API layer. **Severity: suggestion.** Consider basic URL validation (starts with http/https) or document that URL is opaque.
  - See plan-level finding P-8 regarding `RemoteProviderType` extensibility.

#### 09-sync-metadata.md: SyncMetadata Value Object
- **Status**: findings
- **Findings**:
  - See plan-level finding P-14 regarding date comparison edge cases and testability.
  - The `equalsCore` method from `ValueObject<T>` uses `JSON.stringify` for comparison. Date objects serialize differently than ISO strings. If `SyncMetadata` stores `Date` objects in its props, two semantically equal instances might not compare correctly if the Date objects were created at different times. **Severity: minor.** The implementation should ensure dates are stored as ISO strings or that equalsCore is overridden.

#### 10-dependency.md: Dependency Value Object
- **Status**: findings
- **Findings**:
  - See plan-level finding P-12 regarding string vs. typed ID storage.
  - The `reconstitute` factory bypasses validation. If persisted data is corrupted and contains a self-dependency, it will be silently loaded. **Severity: suggestion.** Consider validating even on reconstitution, or document the assumption that persisted data is trusted.

#### 11-value-objects-index.md: Value Objects Index
- **Status**: pass
- **Notes**: Standard barrel file. Correctly lists all exports.

### Phase 2: Domain Entities & Aggregate

#### 01-work-item-entity.md: WorkItem Entity
- **Status**: findings
- **Findings**:
  - `description` is typed as `string` (free-form markdown). No length limit is specified. For very large descriptions, this could impact serialization performance. **Severity: suggestion.** Consider adding a reasonable max length (e.g., 50,000 chars).
  - The `updateDetails` method is restricted to `draft/ready` states, which is appropriate. However, `linkRemote` and `updateSyncMetadata` have no state restrictions. This is correct for sync operations but should be explicitly stated as intentional.
  - The `start(taskRef: TaskId)` method directly imports `TaskId` from the Task domain. See plan-level finding P-3.

#### 02-epic-entity.md: Epic Entity
- **Status**: findings
- **Findings**:
  - `updateDetails` is restricted to `draft` only, but epics may need title/description updates while `active` (e.g., fixing a typo in an active phase). **Severity: minor.** Consider allowing updates in both `draft` and `active` states, or document the rationale for draft-only.
  - No method for reordering epics (changing the `order` field) after activation. Once an epic is active, its order is frozen. **Severity: suggestion.**

#### 03-plan-aggregate.md: Plan Aggregate Root
- **Status**: findings
- **Findings**:
  - See plan-level findings P-1 and P-2 regarding aggregate size and concurrency.
  - The `updateEpic` and `updateWorkItem` methods use an updater function pattern `(epic: Epic) => Result<Epic, DomainError>`. This is a good pattern for immutability. However, the acceptance criteria do not specify what happens if the updater returns an `Err` -- presumably the aggregate returns the error and the internal state is unchanged. This should be explicit.
  - The `hasCircularDependency` method is specified as DFS but the acceptance criteria do not specify a depth limit. For large dependency graphs, unbounded DFS could stack-overflow. **Severity: suggestion.** Consider a max depth limit (e.g., 100) with a clear error if exceeded.
  - The `removeEpic` method checks for work items but does not check for child epics. Removing an epic that has child epics would orphan them. **Severity: minor.** Add acceptance criterion: "should reject removing epic with child epics".
  - No method for transitioning work item status through the aggregate (e.g., `startWorkItem(workItemId, taskRef)`). The acceptance criteria mention "Work item status transitions delegated through the aggregate" but no specific aggregate-level methods are listed for status transitions. Only `updateWorkItem` with an updater is available. **Severity: minor.** Consider adding explicit aggregate-level methods like `startWorkItem`, `completeWorkItem`, `failWorkItem` that coordinate with dependency checks (e.g., cannot start a work item if its blockers are not completed).

#### 04-plan-factory.md: Plan Factory
- **Status**: findings
- **Findings**:
  - `reconstitutePlan` "bypasses creation validation (trusts persisted data)". This is the standard pattern for reconstitution. However, the acceptance criteria do not specify how the factory handles reconstituting nested entities (epics, work items, dependencies). The factory should reconstitute each value object from raw data. **Severity: minor.** Clarify that `reconstitutePlan` accepts fully pre-constructed domain objects in `PlanProps` (not raw strings), meaning the mapper (Phase 4) is responsible for building value objects.

#### 05-plan-repository.md: Plan Repository Interface
- **Status**: findings
- **Findings**:
  - See plan-level finding P-13 regarding `findByWorkItemTaskRef` performance.
  - The interface does not include a `findByRemoteRef` method, which would be useful for sync operations (finding a plan by its remote reference). **Severity: suggestion.**

#### 06-domain-events.md: Domain Events
- **Status**: findings
- **Findings**:
  - The events are well-structured and follow the existing pattern. However, there is no `WorkItemBlockedEvent` or `WorkItemCancelledEvent`. If downstream systems need to react to these transitions (e.g., updating remote status), events should be emitted. **Severity: suggestion.** At minimum, document which transitions emit events and which are silent.
  - `PlanSyncedEvent` includes `provider: RemoteProviderType`. This imports a Planning domain type, which is correct since these events are defined in the Planning domain.

#### 07-planning-module.md: Planning Domain Module
- **Status**: findings
- **Findings**:
  - See plan-level finding P-15 regarding the missing `src/domain/planning/index.ts` barrel file.
  - The task specifies an empty module (like `TaskDomainModule`). This is correct.

### Phase 3: Application Layer Ports

#### 01-work-item-task-bridge.md: WorkItemTaskBridge Interface
- **Status**: findings
- **Findings**:
  - The interface imports `IdentityId` from the Identity domain. See plan-level finding P-3 regarding cross-context type imports.
  - The `handleTaskCompleted` and `handleTaskFailed` methods return `Promise<void>`. If the bridge encounters an error (e.g., Plan not found), it silently swallows it. **Severity: minor.** Consider returning `Promise<Result<void, DomainError>>` so callers (the event listener) can log meaningful errors.

#### 02-plan-orchestrator-service.md: PlanOrchestratorService Interface
- **Status**: findings
- **Findings**:
  - The interface is comprehensive and well-designed. Input types are simple interfaces (not value objects), which is correct for the application boundary.
  - Missing method: `activateEpic`, `completeEpic`, `cancelEpic`. The API layer (Task 10.4) has endpoints for these operations but the orchestrator interface does not expose them. **Severity: major.** Add epic status transition methods to the orchestrator.
  - Missing method: `markWorkItemReady`. The API layer (Task 10.5) has a `POST .../ready` endpoint but no corresponding orchestrator method. **Severity: minor.** Add it.

#### 03-local-plan-storage.md: LocalPlanStorage Interface
- **Status**: pass
- **Notes**: Clean interface. The `basePath` parameter design is appropriate for filesystem operations.

#### 04-remote-plan-provider.md: RemotePlanProvider Interface
- **Status**: findings
- **Findings**:
  - The `pullPlan` method requires `planId: PlanId` which implies a local plan already exists. The interface does not support importing a new plan from a remote source. **Severity: suggestion.** Consider adding `importPlan(projectId: string): Promise<Result<Plan, DomainError>>` or document that initial import is out of scope.
  - `EpicRemoteData` and `WorkItemRemoteData` types are mentioned but not defined in the acceptance criteria. **Severity: minor.** Define at least the shape of these types.

#### 05-plan-sync-service.md: PlanSyncService Interface
- **Status**: findings
- **Findings**:
  - `SyncConflict.localVersion` and `remoteVersion` are typed as `unknown`. This makes conflict resolution difficult for consumers since they cannot inspect the conflicting data without type assertions. **Severity: minor.** Consider a discriminated union or generic type parameter.
  - `resolveConflict` takes `entityId: string` but does not specify the entity type. If two entities (an epic and a work item) happen to have the same ID, this is ambiguous. **Severity: minor.** Add `entityType: 'epic' | 'workItem'` parameter.

#### 06-application-index.md: Application Layer Index
- **Status**: findings
- **Findings**:
  - See plan-level finding P-4 regarding updating `src/application/index.ts`.

### Phase 4: Persistence Layer

#### 01-plan-dto.md: PlanDto
- **Status**: findings
- **Findings**:
  - Missing `version` field in `PlanDto`. See plan-level finding P-2. If optimistic concurrency is added to the aggregate, the DTO must persist the version number.
  - The DTO nests all sub-entities. With `BaseJsonRepository`, each Plan is a single JSON object. For large plans, this is a single large document. This is acceptable for the current scale but should be noted. **Severity: suggestion.**

#### 02-plan-mapper.md: PlanMapper
- **Status**: pass
- **Notes**: Well-specified with round-trip testing. Follows existing mapper patterns.

#### 03-plan-json-repository.md: PlanJsonRepository
- **Status**: findings
- **Findings**:
  - `findByWorkItemTaskRef` will scan all plans via `findEntityByPredicate`. The DTO-level predicate needs to scan each plan's `workItems` array for a matching `taskRef`. This is O(n*m) as noted in P-13. **Severity: minor.** Acceptable for now; note optimization path.
  - The acceptance criteria say "Throws MappingError on invalid data reconstitution". The existing repositories use `Result` types. Throwing exceptions breaks the pattern. **Severity: minor.** Consider returning `null` and logging, or using `Result` consistently.

#### 04-persistence-module-updates.md: Persistence Module Updates
- **Status**: findings
- **Findings**:
  - The task specifies adding `PlanJsonRepository` directly in `PersistenceModule`. The constructor takes `'.data/plans.json'`. This is consistent with the existing pattern. However, the `BaseJsonRepository` constructor expects `(basePath, fileName)` (two parameters), not a single path. Looking at the actual constructor: `constructor(basePath: string, fileName: string)`. The task specifies `new PlanJsonRepository('.data/plans.json')` as a single argument. **Severity: major.** The factory should be `new PlanJsonRepository('.data', 'plans.json')` to match the `BaseJsonRepository` constructor signature.

### Phase 5: Bridge & Event Listener

#### 01-planning-constants.md: Planning Constants
- **Status**: pass
- **Notes**: Clean DI token definitions. Follows existing pattern.

#### 02-work-item-task-bridge-impl.md: WorkItemTaskBridge Implementation
- **Status**: findings
- **Findings**:
  - Step 3 says "Create Task using `createTask()` factory (title from WorkItem title, prompt from WorkItem description)". The `createTask()` factory requires `identityRef: IdentityId`, which comes from the `startWorkItem` parameter. However, WorkItem's `title` is `PlanTitle` (up to 200 chars with spaces/special chars) while Task's `title` requires `Name` (which enforces `[a-zA-Z][a-zA-Z0-9_-]*` pattern, no spaces). **Severity: critical.** The bridge cannot simply pass the WorkItem title to `createTask()`. It must generate a sanitized Name-compatible title (e.g., slugifying the PlanTitle). This is not specified and will cause runtime validation failures.
  - See plan-level finding P-11 regarding orphaned tasks.
  - The bridge emits `TaskCreatedEvent(taskId, autoStart: true)`. This event is defined in the Task domain (`src/domain/task/events/task-created.event.ts`). The Planning infrastructure is emitting a Task domain event. This is architecturally questionable -- the Task domain should own its own event emission. **Severity: minor.** Consider having the bridge call a Task application service (e.g., `TaskExecutorService.startTask()`) directly instead of emitting the event. The event-based approach works but the bridge is acting as if it were inside the Task domain.

#### 03-planning-event-listener.md: PlanningEventListener
- **Status**: findings
- **Findings**:
  - The listener uses `@OnEvent(TaskCompletedEvent.eventName, { async: true })`. The `async: true` flag means the event handler runs asynchronously without blocking the emitter. This is correct for cross-context communication.
  - The acceptance criteria say "Only processes events for tasks that have a linked WorkItem (bridge handles this check)". This means the listener will be invoked for ALL task completion events, not just those related to planning. The bridge's `handleTaskCompleted` must check `findByWorkItemTaskRef` and return silently if no plan is found. This is specified but should be more prominent. **Severity: suggestion.**

#### 04-plan-orchestrator-impl.md: PlanOrchestratorService Implementation
- **Status**: findings
- **Findings**:
  - See Phase 3 finding for Task 3.2 -- the orchestrator interface is missing epic status transition methods and `markWorkItemReady`. The implementation task inherits this gap.
  - The task says "All methods return `Result<Plan, DomainError>` for error handling". But `getPlan` returns `Plan | null` and `getAllPlans` returns `Plan[]` and `deletePlan` returns `void`. These are correct but the blanket statement is inaccurate. **Severity: suggestion.** Fix the description.

### Phase 6: Local Markdown Storage

#### 01-markdown-parser.md: MarkdownParser
- **Status**: findings
- **Findings**:
  - "Robust parsing (handles missing sections gracefully)" is vague. **Severity: minor.** Specify concrete behaviors: What happens if a task file has no `## Acceptance Criteria` section? What if a README has no status table? Default values should be specified.
  - The parser needs to handle the mapping between markdown status labels (e.g., "Not Started", "In Progress", "Completed") and domain status types (`draft`, `in_progress`, `completed`). This mapping is not specified. **Severity: minor.** Define the status label mapping explicitly.
  - No specification for preserving unknown/custom markdown sections during round-trip. If a user manually adds a `## Notes` section to a task file, will it survive an export -> import -> export cycle? **Severity: suggestion.**

#### 02-markdown-plan-storage.md: MarkdownPlanStorage
- **Status**: findings
- **Findings**:
  - "Cleans up old files not in current plan" -- this deletes files that were previously generated but are no longer part of the plan. This is destructive. If a user manually added a file to the plan directory, it would be deleted on save. **Severity: minor.** Consider only cleaning up files that match the naming pattern (e.g., `NN-*.md`) rather than all files.
  - The `load` method needs to generate/assign IDs to entities that do not have them in the markdown (markdown files typically do not store UUIDs). This is not specified. **Severity: minor.** Clarify whether IDs are embedded in markdown (e.g., in frontmatter or a metadata section) or generated on import.

### Phase 7: Remote Providers

#### 01-remote-provider-registry.md: RemoteProviderRegistry
- **Status**: pass
- **Notes**: Clean registry pattern. Follows standard service locator design.

#### 02-gitlab-plan-provider.md: GitLabPlanProvider
- **Status**: findings
- **Findings**:
  - "Epic -> GitLab Milestone (title, description)". GitLab milestones are flat -- they do not support nesting. The plan uses nested epics (parentEpicRef). The mapping for nested epics is not specified. **Severity: minor.** Document how nested epics map to milestones (e.g., flatten to multiple milestones, or only map root epics).
  - "Dependencies -> Issue links or references in description". GitLab has an actual Issue Links API (available in some tiers). The choice between API-based links and description references should be explicit. **Severity: suggestion.**
  - No mention of pagination for the GitLab API. `pullPlan` fetches all milestones and issues, but GitLab paginates responses by default (20 per page). **Severity: minor.** Specify pagination handling.
  - No mention of rate limiting or retry logic for API calls. **Severity: suggestion.**

#### 03-github-plan-provider.md: GitHubPlanProvider
- **Status**: findings
- **Findings**:
  - Same nested epic mapping issue as GitLab. GitHub milestones are also flat. **Severity: minor.**
  - Same pagination concern as GitLab. GitHub REST API paginates at 30 items per page. **Severity: minor.**
  - `projectId format: 'owner/repo'` -- good specification.

### Phase 8: Sync Service

#### 01-plan-sync-service-impl.md: PlanSyncServiceImpl
- **Status**: findings
- **Findings**:
  - The sync algorithm is "publish first, then pull". This means local changes always win in a race condition (they are published before remote changes are pulled). This is a specific conflict resolution strategy choice that should be documented more prominently. **Severity: minor.**
  - `resolveConflict` does not specify how the conflict state is tracked. After `pullFromRemote` returns conflicts, where are they stored? The `SyncResult` is returned to the API caller, but if the caller wants to resolve later, how does the system know which conflicts are pending? **Severity: minor.** Consider storing unresolved conflicts in the Plan aggregate or a separate conflict store.
  - No specification for what happens when the remote provider is not available (network error). Should the sync be transactional (all or nothing) or partial? **Severity: minor.** Document the failure semantics.
  - Entities without a `RemoteRef` (never published) are not pulled from remote because there is no mapping. But `publishToRemote` only publishes entities "with local changes" (based on SyncMetadata). A newly created entity has never been synced, so `hasLocalChanges` depends on `lastModifiedLocally` being set. The factory creates entities with `SyncMetadata.empty()` which has no timestamps. **Severity: minor.** Clarify: does `hasLocalChanges` return true when `lastSyncedAt` is undefined and `lastModifiedLocally` is also undefined? The acceptance criteria for SyncMetadata (Task 1.9) say "never synced but locally modified" which requires `lastModifiedLocally` to be set. But the factory does not set it. The orchestrator or entity creation must call `markLocallyModified()`.

### Phase 9: Infrastructure Module

#### 01-planning-module.md: PlanningModule
- **Status**: findings
- **Findings**:
  - The task specifies "Provider registration factory for registering providers with registry on module init". This implies an `OnModuleInit` hook or a factory that registers providers. This pattern is not used elsewhere in the codebase and needs more specification. **Severity: minor.** Provide a code example for the factory registration pattern.
  - The task says remote providers are "conditionally registered based on environment variables". The NestJS conditional registration pattern (`useFactory` with `process.env` check) should be specified. **Severity: minor.**
  - The module does not export `WORK_ITEM_TASK_BRIDGE` -- only the orchestrator, storage, sync service, and registry. This is correct since the bridge is an internal implementation detail. Good design.

### Phase 10: API Layer

#### 01-planning-dtos.md: Planning DTOs
- **Status**: findings
- **Findings**:
  - See plan-level finding P-10 regarding missing `StartWorkItemRequestDto`.
  - `SyncRequestDto` includes `provider` and `projectId`. These are sensitive configuration values that should ideally come from server-side configuration rather than the request body. **Severity: suggestion.** Consider making provider/projectId configurable at the Plan level (stored in the aggregate) rather than requiring them on every sync request.
  - No validation decorators are specified (e.g., `class-validator` decorators). The existing codebase does not seem to use them either, so this is consistent. **Severity: suggestion.**

#### 02-planning-mapper.md: Planning Mapper
- **Status**: findings
- **Findings**:
  - The mapper mentions `sessionRef` in the criteria ("Optional fields: remoteRef, taskRef, sessionRef") but the WorkItem entity does not have a `sessionRef`. **Severity: minor.** Remove `sessionRef` from the mapper spec or add it to the entity if intended.

#### 03-plan-controller.md: PlanController
- **Status**: pass
- **Notes**: Standard CRUD controller. Follows existing patterns.

#### 04-plan-epics-controller.md: PlanEpicsController
- **Status**: findings
- **Findings**:
  - Endpoints for `activate`, `complete`, `cancel` are defined but the `PlanOrchestratorService` interface (Task 3.2) does not have corresponding methods. See Phase 3 finding. The controller will need orchestrator methods that do not exist. **Severity: major (inherited from P3).**

#### 05-plan-work-items-controller.md: PlanWorkItemsController
- **Status**: findings
- **Findings**:
  - `POST /plans/:planId/dependencies` and `DELETE /plans/:planId/dependencies` are placed in the WorkItems controller. Since dependencies are a Plan-level concept (not specific to a single work item), they might be better placed in the PlanController or a dedicated DependenciesController. **Severity: suggestion.**
  - `DELETE /plans/:planId/dependencies` uses a request body for `from` and `to`. HTTP DELETE with a body is technically allowed but not universally supported by all HTTP clients and proxies. **Severity: minor.** Consider using query parameters instead or a POST endpoint for removal.

#### 06-plan-sync-controller.md: PlanSyncController
- **Status**: findings
- **Findings**:
  - `POST /plans/:planId/export` and `POST /plans/:planId/import` are local markdown operations but are placed in the "sync" controller alongside remote sync. These are conceptually different (local file I/O vs. remote API sync). **Severity: suggestion.** Consider placing export/import in the PlanController or a separate controller.
  - The `import` endpoint creates a Plan from markdown files, but the plan already has a Plan with the given `planId` (since the URL includes it). How does import work -- does it overwrite the existing plan or create a new one? **Severity: minor.** Clarify semantics.

### Phase 11: Integration & Wiring

#### 01-app-module-updates.md: AppModule Updates
- **Status**: pass
- **Notes**: Straightforward module registration. Follows existing pattern.

#### 02-api-module-updates.md: ApiModule Updates
- **Status**: pass
- **Notes**: Standard controller registration.

#### 03-integration-tests.md: Integration Tests
- **Status**: findings
- **Findings**:
  - The plan lifecycle test simulates "task completion" but does not specify how. In the actual system, task completion is driven by the `TaskCompletionDetectorService` processing session messages. The integration test needs to either: (a) emit `TaskCompletedEvent` directly via EventEmitter2, or (b) mock the entire task execution pipeline. Option (a) is simpler and more appropriate for an integration test of the Planning context. **Severity: minor.** Specify that the test emits events directly.
  - No test for concurrent modifications (e.g., API update + event-driven update at the same time). This is a critical scenario given the asynchronous event flow. **Severity: minor.** At minimum, add it to the test plan as a known limitation.
  - No test for the bridge creating a Task with the correct properties (title sanitization issue from P-5.2). **Severity: minor (inherited).**

#### 04-final-verification.md: Final Verification
- **Status**: pass
- **Notes**: Comprehensive verification checklist. Covers build, typecheck, lint, format, and test.

## Summary Statistics

- **Tasks reviewed**: 48 (across 11 phases)
- **Findings by severity**:
  - Critical: 1 (bridge title/name type mismatch)
  - Major: 5 (aggregate size, missing concurrency control, cross-context coupling, missing orchestrator methods, BaseJsonRepository constructor signature)
  - Minor: 27
  - Suggestion: 13
- **Tasks with pass status**: 13
- **Tasks with findings**: 35

## Top Priority Actions

1. **CRITICAL**: Fix the WorkItem title (PlanTitle) to Task title (Name) incompatibility in the bridge (Task 5.2). The `Name` value object enforces `[a-zA-Z][a-zA-Z0-9_-]*` while `PlanTitle` allows spaces and special characters. The bridge must sanitize or transform the title.

2. **MAJOR**: Add epic status transition methods (`activateEpic`, `completeEpic`, `cancelEpic`) and `markWorkItemReady` to the `PlanOrchestratorService` interface (Task 3.2) and implementation (Task 5.4). Without these, the API endpoints in Task 10.4 and 10.5 have no backend support.

3. **MAJOR**: Fix the `PlanJsonRepository` constructor in Task 4.4. `BaseJsonRepository` takes `(basePath, fileName)` not a single path.

4. **MAJOR**: Add optimistic concurrency control specification. The Plan aggregate should increment its version on mutation, and the repository should reject stale writes.

5. **MAJOR**: Reduce cross-context coupling by introducing a `TaskRef` value object in the Planning domain instead of importing `TaskId` directly from the Task domain.
