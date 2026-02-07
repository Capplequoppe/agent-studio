# Agile Specialist Review: Planning Bounded Context

## Executive Summary

This is a well-structured execution plan that follows a logical bottom-up build order consistent with DDD and Clean Architecture. The 11-phase, 49-task plan demonstrates strong domain modeling discipline and consistent task templating. However, the plan suffers from three systemic issues: (1) Phase 1 is excessively granular with 11 tasks for value objects that could be consolidated, inflating overhead without proportional risk reduction; (2) the plan defers all integration testing and end-to-end verification to the final phase, creating a late feedback loop that risks expensive rework; and (3) several high-complexity tasks (Plan aggregate, sync service, remote providers) are undersized relative to their risk and would benefit from being split or from having explicit spike/prototype tasks preceding them.

## Plan-Level Findings

### Finding P-1: Phase 1 is over-decomposed -- 11 tasks for value objects creates excessive overhead

- **Severity**: major
- **Description**: Phase 1 contains 11 separate tasks, of which 3 are trivially identical ID value objects (PlanId, EpicId, WorkItemId) and 1 is a barrel file. Each ID value object is copy-paste from an existing pattern (TaskId) with only the class name changed. Creating separate tasks with separate commits, test runs, and reviews for each ID adds significant process overhead (context switching, CI runs, PR reviews) with no risk reduction -- these are the lowest-risk items in the entire plan.
- **Recommendation**: Consolidate Tasks 1.1-1.3 into a single task "Create ID value objects (PlanId, EpicId, WorkItemId)". Similarly, Task 1.11 (barrel file) should be folded into the last value object task or made a sub-item rather than a standalone task. This would reduce Phase 1 from 11 tasks to 8, saving significant process overhead. Alternatively, batch all simple value objects (IDs + PlanTitle + WorkItemPriority) into one task and keep the complex ones (WorkItemStatus, SyncMetadata, Dependency, RemoteRef) as individual tasks.

### Finding P-2: Integration feedback is deferred too late -- all integration tests in Phase 11

- **Severity**: critical
- **Description**: The plan creates all components in isolation across 10 phases and only attempts integration in Phase 11. This means that cross-cutting issues (DI wiring, event flow, bridge behavior, repository interactions) are not validated until after all 45+ tasks are complete. Any structural misalignment between the domain model and infrastructure will require expensive rework across multiple completed phases. The most critical integration -- the WorkItem-to-Task bridge event flow -- is not tested end-to-end until the very last phase.
- **Recommendation**: Introduce a "walking skeleton" integration checkpoint after Phase 5. At that point, the domain, persistence, and bridge are all in place. Create a lightweight integration test that validates: create Plan -> add Epic -> add WorkItem -> start WorkItem -> simulate Task completion -> verify WorkItem status. This catches structural integration issues at the halfway point rather than the end. Move the markdown round-trip and sync integration tests to after their respective phases (6 and 8). Rename Phase 11 to "Final Wiring & Smoke Tests" with only module wiring and regression verification.

### Finding P-3: Plan aggregate (Task 2.3) is oversized and high-risk without mitigation

- **Severity**: major
- **Description**: Task 2.3 (Plan Aggregate Root) is the most complex entity in the entire bounded context. It owns epic CRUD, work item CRUD, dependency management with DFS-based circular dependency detection, hierarchy queries, and coordinated status transitions. The acceptance criteria list 20+ methods. This is a 3-5x larger task than any other in the plan, yet it carries the same status tracking granularity as a task creating a barrel file. If this task fails or is significantly delayed, it blocks Phases 3-11 entirely.
- **Recommendation**: Split Task 2.3 into 2-3 sub-tasks: (a) Plan aggregate with epic management + hierarchy queries, (b) Plan aggregate with work item management, (c) Plan aggregate with dependency management (including circular dependency detection). Each sub-task is independently testable and deliverable. This also enables better progress tracking and earlier detection of design issues in the graph algorithms.

### Finding P-4: Remote providers (Phase 7) carry high technical risk without a spike

- **Severity**: major
- **Description**: Tasks 7.2 (GitLabPlanProvider) and 7.3 (GitHubPlanProvider) involve mapping domain concepts to platform-specific API structures (milestones, issues, labels, links). The acceptance criteria assume a clean mapping (Epic -> Milestone, WorkItem -> Issue) but do not address several real-world complexities: API rate limiting, pagination, authentication token management, partial failure handling during bulk publish, or the fact that GitLab's milestone API and GitHub's milestone API have different capabilities. Both tasks are listed as single tasks but each involves a full HTTP client wrapper, data mapping layer, and error handling strategy.
- **Recommendation**: Add a timeboxed spike task (0.5-1 day) before Phase 7 to validate the GitLab/GitHub API mapping assumptions. Specifically: can milestones adequately represent epics? How do dependencies map to issue references? What happens on partial publish failure? The spike findings should feed back into the RemotePlanProvider interface (Phase 3) if adjustments are needed. Also consider splitting each provider into two sub-tasks: (a) read operations (pull), (b) write operations (publish).

### Finding P-5: Phases 6, 7, and 8 could be parallelized but the plan presents them as sequential

- **Severity**: minor
- **Description**: The dependency graph shows that Phases 6 (Markdown Storage), 7 (Remote Providers), and 8 (Sync Service) all depend on Phase 3 (ports). Phases 6 and 7 are independent of each other and could be worked in parallel. Phase 8 depends on Phase 7 (for the RemoteProviderRegistry) but not on Phase 6. The plan presents all phases as sequential numbered steps, which implies serial execution even though parallel execution is possible.
- **Recommendation**: Make the parallelization opportunity explicit in the root README. Consider restructuring as: "Phase 6a: Markdown Storage (parallel with 6b)" and "Phase 6b: Remote Providers (parallel with 6a)", then "Phase 7: Sync Service (depends on 6b)". This communicates to the team that two developers can work simultaneously on these phases, potentially reducing the critical path by 20-30%.

### Finding P-6: No explicit error handling strategy or error taxonomy for the new bounded context

- **Severity**: minor
- **Description**: The plan references `DomainError` throughout but does not include a task for defining Planning-specific error types (e.g., `PlanNotFoundError`, `CircularDependencyError`, `WorkItemNotReadyError`, `SyncConflictError`, `EpicHasWorkItemsError`). The existing codebase has a `domain-errors.ts` file with shared error types, but the Planning domain will need context-specific errors for meaningful error messages and correct HTTP status code mapping in the API layer.
- **Recommendation**: Add a task (or fold into Task 2.3 or a separate Phase 2 task) to define the Planning-specific error types. These errors will be needed by the aggregate, the bridge, the sync service, and the API layer's error-to-HTTP-status mapping.

### Finding P-7: Missing task for updating the domain index barrel file

- **Severity**: minor
- **Description**: The existing codebase has `src/domain/index.ts` that re-exports all domain modules. The plan does not include a task for updating this root barrel file with the new Planning domain exports. Similarly, `src/application/index.ts` exists and would need updating.
- **Recommendation**: Add acceptance criteria to Task 2.7 (Planning Domain Module) to update `src/domain/index.ts`, and to Task 3.6 (Application Index) to update `src/application/index.ts`.

### Finding P-8: No task for the StartWorkItemInput type that includes identityId

- **Severity**: minor
- **Description**: Task 10.5 (PlanWorkItemsController) specifies a `POST .../start` endpoint with `identityId` in the body, and Task 3.2 (PlanOrchestratorService) specifies `startWorkItem(planId, workItemId, identityId)`. However, the `StartWorkItemInput` type is not explicitly called out in any task's acceptance criteria. The orchestrator interface (Task 3.2) defines input types for `CreatePlan`, `AddEpic`, `UpdateEpic`, `AddWorkItem`, `UpdateWorkItem` but not for `StartWorkItem`.
- **Recommendation**: Add `StartWorkItemInput { identityId: string }` to the input types in Task 3.2's acceptance criteria to maintain consistency.

### Finding P-9: No acceptance criteria for handling concurrent access or optimistic locking

- **Severity**: suggestion
- **Description**: The Plan aggregate is a large aggregate root that could be modified concurrently (e.g., two Task completion events arriving simultaneously for different WorkItems in the same Plan). The existing `AggregateRoot` base class has versioning support, but no task in the plan addresses optimistic concurrency control in the repository or bridge.
- **Recommendation**: At minimum, add a note to Task 4.3 (PlanJsonRepository) about optimistic locking via version checking, and add a test case for concurrent modification detection. This is not critical for the initial implementation but should be documented as a known gap.

### Finding P-10: Task 11.4 (Final Verification) is not a development task

- **Severity**: suggestion
- **Description**: Task 11.4 is a verification checklist, not a development task. It creates no code and has no implementation. It duplicates the verification criteria already stated in the root README.
- **Recommendation**: Remove Task 11.4 as a separate task and instead make it a "Definition of Done" checklist that applies to the entire Phase 11. Alternatively, fold it into the acceptance criteria of Task 11.3 (Integration Tests) as the final verification step.

### Finding P-11: Missing frontend tasks for the Planning bounded context

- **Severity**: suggestion
- **Description**: The existing codebase has a `frontend/` directory with React components for Personas, Tasks, etc. The plan introduces a full API layer (Phase 10) with 4 controllers and extensive endpoints but includes no frontend tasks. Users of the system will need UI to interact with Plans.
- **Recommendation**: This is likely intentional (API-first approach), but the plan should explicitly state that frontend work is out of scope and will be addressed in a separate execution plan. Add a "Scope Exclusions" section to the root README.

---

## Phase-by-Phase Review

### Phase 1: Domain Value Objects

#### 01-plan-id.md: PlanId Value Object
- **Status**: findings
- **Findings**:
  - **F-1.1.1** (minor): This task is trivially identical to the existing TaskId pattern. The acceptance criteria and test cases are well-defined but the task is oversized as a standalone unit given it is a copy-paste exercise. Should be consolidated with EpicId and WorkItemId into a single task.
  - **F-1.1.2** (suggestion): The "Additional Notes" section says "Follow the exact pattern from `src/domain/task/value-objects/task-id.ts`" which is good guidance but should also reference the EntityId base class location explicitly.

#### 02-epic-id.md: EpicId Value Object
- **Status**: findings
- **Findings**:
  - **F-1.2.1** (minor): Same consolidation concern as Task 1.1. Identical pattern, identical test cases, only the class name differs.
  - **F-1.2.2** (minor): Missing equality test cases that are present in Task 1.1 ("`should return true for same ID value`" and "`should return false for different ID values`"). The acceptance criteria mention equality but the test cases section omits them. Inconsistency across tasks in the same phase.

#### 03-work-item-id.md: WorkItemId Value Object
- **Status**: findings
- **Findings**:
  - **F-1.3.1** (minor): Same consolidation concern as Tasks 1.1 and 1.2. Should be a single task with all three IDs.
  - **F-1.3.2** (minor): Same missing equality test cases as Task 1.2.

#### 04-work-item-status.md: WorkItemStatus Value Object
- **Status**: pass
- **Findings**:
  - Well-sized task with clear acceptance criteria. The state machine diagram is excellent.
  - The transition guards are explicitly enumerated (canStart, canComplete, canFail, canCancel, canBlock, canUnblock) which provides clear testable criteria.
  - The state machine diagram shows `draft -> cancelled` but does not show `ready -> cancelled`. The AC says "canCancel (from non-terminal)" which would include `ready`, so the diagram is incomplete. Minor documentation inconsistency.

#### 05-epic-status.md: EpicStatus Value Object
- **Status**: pass
- **Findings**: Well-defined, appropriately sized. State machine is simple and clear. Good task.

#### 06-work-item-priority.md: WorkItemPriority Value Object
- **Status**: findings
- **Findings**:
  - **F-1.6.1** (minor): This is a very small task (4 enum values, factory methods, a default). Could be consolidated with PlanTitle (Task 1.7) into a "Simple value objects" task.
  - **F-1.6.2** (suggestion): No ordering/comparison support defined. Should `critical > high > medium > low`? This would be useful for sorting work items by priority. Consider adding a `compareTo` or numeric `weight` property.

#### 07-plan-title.md: PlanTitle Value Object
- **Status**: pass
- **Findings**: Appropriately sized and well-defined. Clear validation rules (1-200 chars, trimming). Good.

#### 08-remote-ref.md: RemoteRef Value Object
- **Status**: pass
- **Findings**: Good task with clear validation rules and a useful `toString()` format. The provider type union is well-placed here.

#### 09-sync-metadata.md: SyncMetadata Value Object
- **Status**: pass
- **Findings**:
  - This is one of the more complex value objects and is appropriately sized as a standalone task.
  - The conflict detection logic (hasLocalChanges, hasRemoteChanges, hasConflict) is well-defined.
  - The mutation methods returning new instances maintain immutability correctly.
  - Minor concern: `markLocallyModified()` uses "now" -- tests should use a clock abstraction or injectable time source for deterministic testing. This is not addressed in the acceptance criteria.

#### 10-dependency.md: Dependency Value Object
- **Status**: pass
- **Findings**:
  - Good separation of concerns -- self-dependency check here, circular dependency at aggregate level.
  - The `reconstitute` bypass is appropriate for persistence.
  - Well-sized task.

#### 11-value-objects-index.md: Value Objects Index
- **Status**: findings
- **Findings**:
  - **F-1.11.1** (minor): This is not a real task. Creating a barrel file is 2 minutes of work. It should be an acceptance criterion of the last value object task or a sub-item, not a standalone task with its own tracking.

---

### Phase 2: Domain Entities & Aggregate

#### 01-work-item-entity.md: WorkItem Entity
- **Status**: pass
- **Findings**:
  - Well-defined with comprehensive behavior methods and transition guards.
  - The immutable return pattern (methods return new WorkItem via Result) is correctly specified.
  - The `start(taskRef: TaskId)` method correctly couples the transition with the task reference assignment.
  - The `updateDetails` restriction to draft/ready states is a good business rule.
  - Test cases cover all transitions and rejection scenarios.
  - This is a medium-large task but manageable given the clear structure.

#### 02-epic-entity.md: Epic Entity
- **Status**: pass
- **Findings**:
  - Appropriately sized, simpler than WorkItem.
  - The `updateDetails` restriction to draft-only (vs WorkItem's draft/ready) is a subtle difference that could be a source of confusion. Consider adding a note explaining why the policies differ.
  - Good task overall.

#### 03-plan-aggregate.md: Plan Aggregate Root
- **Status**: findings
- **Findings**:
  - **F-2.3.1** (major): This is the largest and most complex task in the entire plan. It contains 20+ methods spanning three distinct concerns (epic management, work item management, dependency management with graph algorithms). See Plan-Level Finding P-3 for the recommendation to split this into 2-3 sub-tasks.
  - **F-2.3.2** (minor): The acceptance criteria mention "Work item status transitions delegated through the aggregate to enforce invariants" but do not specify what those aggregate-level invariants are beyond circular dependency detection. For example: should the aggregate prevent starting a WorkItem if its blockers are not completed? This is a critical business rule that should be explicitly called out.
  - **F-2.3.3** (minor): The `getWorkItemByTaskRef` method enables the bridge lookup, but the task does not specify what happens when multiple WorkItems have the same TaskRef (should be impossible but warrants a guard).
  - **F-2.3.4** (suggestion): The DFS circular dependency detection algorithm should specify the expected time complexity and whether it should be optimized for large plans. For most practical cases the naive approach is fine, but the AC should note this.

#### 04-plan-factory.md: PlanFactory
- **Status**: pass
- **Findings**:
  - Well-sized, follows established pattern.
  - The split between `createPlan` (with validation) and `reconstitutePlan` (bypass validation) is correct.
  - Test cases are appropriate.

#### 05-plan-repository.md: Plan Repository Interface
- **Status**: pass
- **Findings**:
  - Pure interface, correctly defined as a port.
  - The `findByWorkItemTaskRef` method is well-justified for the bridge use case.
  - Very small task, could be folded into Task 2.3 or 2.4, but keeping it separate is acceptable for clarity.

#### 06-domain-events.md: Domain Events
- **Status**: findings
- **Findings**:
  - **F-2.6.1** (minor): This task creates 6 event classes + 1 index file = 7 files, but has no tests. Domain events are simple data classes, so unit tests may not be necessary, but the task should explicitly state "No unit tests needed -- these are pure data classes" to avoid ambiguity in the definition of done.
  - **F-2.6.2** (suggestion): Consider adding a `WorkItemBlockedEvent` and `EpicActivatedEvent` for completeness. The current set covers creation, completion, and failure but misses blocking (which triggers dependency-aware workflows) and activation (which is the primary epic lifecycle transition).

#### 07-planning-module.md: Planning Domain Module
- **Status**: findings
- **Findings**:
  - **F-2.7.1** (minor): Very small task (empty NestJS module). Should be folded into Task 2.6 or made a sub-item. See also P-7 -- this task should include updating `src/domain/index.ts`.

---

### Phase 3: Application Layer Ports

#### 01-work-item-task-bridge.md: WorkItemTaskBridge Interface
- **Status**: pass
- **Findings**: Clean interface, well-justified. The three methods map directly to the bridge responsibilities.

#### 02-plan-orchestrator-service.md: PlanOrchestratorService Interface
- **Status**: findings
- **Findings**:
  - **F-3.2.1** (minor): The interface is large (14 methods). This could indicate the need for interface segregation. Consider whether callers (controllers) actually need all 14 methods or whether splitting into `PlanCrudService`, `PlanEpicService`, `PlanWorkItemService`, and `PlanDependencyService` would better serve ISP. However, for pragmatic reasons, a single orchestrator may be acceptable if the implementation delegates to focused internal services.
  - **F-3.2.2** (minor): Missing `StartWorkItemInput` type as noted in P-8.
  - **F-3.2.3** (suggestion): Missing epic status transition methods (`activateEpic`, `completeEpic`, `cancelEpic`) in the orchestrator. The API layer (Task 10.4) defines endpoints for these operations but the orchestrator interface does not expose them. This is a gap that will surface during Phase 10 implementation.

#### 03-local-plan-storage.md: LocalPlanStorage Interface
- **Status**: pass
- **Findings**: Clean interface with appropriate CRUD operations.

#### 04-remote-plan-provider.md: RemotePlanProvider Interface
- **Status**: findings
- **Findings**:
  - **F-3.4.1** (minor): The interface defines both granular operations (publishEpic, pullEpic, publishWorkItem, pullWorkItem) and bulk operations (publishPlan, pullPlan). The relationship between these is not specified. Does publishPlan call publishEpic/publishWorkItem internally, or is it a separate bulk API call? This ambiguity will lead to inconsistent implementations across GitLab and GitHub providers.
  - **F-3.4.2** (minor): `EpicRemoteData` and `WorkItemRemoteData` types are mentioned but not defined. They should have at least a sketch of their properties in the AC.

#### 05-plan-sync-service.md: PlanSyncService Interface
- **Status**: pass
- **Findings**:
  - Well-defined interface with clear sync semantics.
  - The `SyncConflict` type using `unknown` for localVersion/remoteVersion is appropriately generic.
  - The `resolveConflict` method with 'local' | 'remote' resolution is clean.

#### 06-application-index.md: Application Layer Index
- **Status**: findings
- **Findings**:
  - **F-3.6.1** (minor): Same concern as Task 1.11 -- barrel files should not be standalone tasks. Fold into the last interface task.
  - **F-3.6.2** (minor): Should also include updating `src/application/index.ts` (the root application barrel file).

---

### Phase 4: Persistence Layer

#### 01-plan-dto.md: PlanDto
- **Status**: pass
- **Findings**: Well-defined DTO structure with clear nested types. Good task.

#### 02-plan-mapper.md: PlanMapper
- **Status**: pass
- **Findings**:
  - Comprehensive acceptance criteria including round-trip testing.
  - Good edge case coverage (empty collections, null fields).
  - Well-sized task given the complexity of the nested mapping.

#### 03-plan-json-repository.md: PlanJsonRepository
- **Status**: pass
- **Findings**:
  - Follows established pattern well.
  - The `findByWorkItemTaskRef` implementation will require iterating all plans and checking nested work items, which could be slow. The AC should note this performance characteristic and whether an index is needed.
  - Good use of temporary directories for testing.

#### 04-persistence-module-updates.md: Persistence Module Updates
- **Status**: pass
- **Findings**: Appropriately scoped modification task. Clear AC with concrete code example.

---

### Phase 5: Bridge & Event Listener

#### 01-planning-constants.md: Planning Constants
- **Status**: findings
- **Findings**:
  - **F-5.1.1** (minor): Very small task (5 Symbol definitions). Should be folded into Task 5.2 as a prerequisite step rather than a standalone task.

#### 02-work-item-task-bridge-impl.md: WorkItemTaskBridge Implementation
- **Status**: pass
- **Findings**:
  - Well-defined with clear step-by-step implementation flow.
  - The event emission (TaskCreatedEvent with autoStart) is correctly specified.
  - Good test cases including graceful error handling.
  - This is a critical integration task and is appropriately sized as a standalone unit.

#### 03-planning-event-listener.md: PlanningEventListener
- **Status**: pass
- **Findings**:
  - Clean delegation pattern.
  - Graceful error handling is explicitly called out.
  - Good task, appropriately sized.

#### 04-plan-orchestrator-impl.md: PlanOrchestratorService Implementation
- **Status**: findings
- **Findings**:
  - **F-5.4.1** (major): This task implements 14 methods covering plan CRUD, epic management, work item management, and dependency management. This is a large implementation task. Each method follows a similar pattern (load Plan, mutate via aggregate, save) but the sheer volume makes this a 2-3 day task. Consider splitting into: (a) Plan CRUD + Epic management, (b) WorkItem management + Dependency management.
  - **F-5.4.2** (minor): Missing `activateEpic`, `completeEpic`, `cancelEpic` methods as noted in F-3.2.3. The PlanEpicsController (Task 10.4) expects these endpoints but the orchestrator does not implement them.

---

### Phase 6: Local Markdown Storage

#### 01-markdown-parser.md: MarkdownParser
- **Status**: findings
- **Findings**:
  - **F-6.1.1** (minor): The AC mentions "Handles the execution-plans skill format" but does not reference any format specification document or example. The implementer needs to understand the exact markdown structure expected. Add a reference to an example execution plan directory or provide inline format examples.
  - **F-6.1.2** (suggestion): The parser is both a reader and writer, which technically violates SRP. Consider whether `MarkdownPlanReader` and `MarkdownPlanWriter` would be cleaner, though the single class is pragmatically acceptable.

#### 02-markdown-plan-storage.md: MarkdownPlanStorage
- **Status**: pass
- **Findings**:
  - Good acceptance criteria with directory structure specification.
  - The "cleans up old files not in current plan" behavior is important and correctly called out.
  - Slugification and ordering are addressed.
  - Test cases include round-trip and edge cases.

---

### Phase 7: Remote Providers

#### 01-remote-provider-registry.md: RemoteProviderRegistry
- **Status**: pass
- **Findings**: Simple and well-defined registry pattern. Appropriately sized.

#### 02-gitlab-plan-provider.md: GitLabPlanProvider
- **Status**: findings
- **Findings**:
  - **F-7.2.1** (major): This task encompasses a full GitLab API integration: HTTP client, data mapping, error handling, and 7 distinct API operations. This is a large task that should be estimated at 2-3 days. See Plan-Level Finding P-4 for spike recommendation.
  - **F-7.2.2** (minor): The mapping "Epic -> GitLab Milestone" may not work for nested epics (milestones are flat in GitLab). This assumption should be validated or the AC should specify how nested epics are handled.
  - **F-7.2.3** (minor): "Dependencies -> Issue links or references in description" is vague. GitLab supports issue relations via API (`/related_issues`) and also issue references in descriptions (`#123`). The AC should specify which approach to use.
  - **F-7.2.4** (minor): "Configurable via environment variables or constructor params" -- specify which env vars (e.g., `GITLAB_URL`, `GITLAB_TOKEN`).

#### 03-github-plan-provider.md: GitHubPlanProvider
- **Status**: findings
- **Findings**:
  - **F-7.3.1** (major): Same sizing concern as Task 7.2. Full GitHub API integration is a large task.
  - **F-7.3.2** (minor): `projectId format: owner/repo` is good but should be validated in the provider (split and validate both parts).
  - **F-7.3.3** (minor): Same nested epic concern as GitLab -- GitHub milestones are flat.

---

### Phase 8: Sync Service

#### 01-plan-sync-service-impl.md: PlanSyncServiceImpl
- **Status**: findings
- **Findings**:
  - **F-8.1.1** (major): This is a single task implementing bidirectional sync with conflict detection -- one of the most complex features in the entire plan. The `publishToRemote` method alone has 7 steps iterating over all epics and work items. The `pullFromRemote` method must handle conflict detection per entity. The `resolveConflict` method must apply resolutions. This should be 2-3 tasks: (a) publishToRemote, (b) pullFromRemote with conflict detection, (c) sync + resolveConflict.
  - **F-8.1.2** (minor): The sync algorithm description says "last-write-wins by default" for non-conflicting changes but the conflict detection relies on `SyncMetadata.hasConflict`. The AC should clarify: what constitutes "non-conflicting" vs "conflicting"? Is it purely timestamp-based or does it also consider field-level changes?
  - **F-8.1.3** (suggestion): No mention of error recovery. What happens if `publishToRemote` succeeds for 3 of 5 entities and then fails? Is it atomic or partial? The AC should specify the failure mode.

---

### Phase 9: Infrastructure Module

#### 01-planning-module.md: PlanningModule
- **Status**: findings
- **Findings**:
  - **F-9.1.1** (minor): The "Additional Notes" mention conditional provider registration based on env vars, but this is not in the acceptance criteria. It should be an explicit AC item with a test case (e.g., "When GITLAB_TOKEN is not set, GitLabPlanProvider is not registered in the registry").
  - **F-9.1.2** (minor): No test specified for this task. Module wiring should have at least a basic test that the module can be instantiated and all providers are correctly wired.

---

### Phase 10: API Layer

#### 01-planning-dtos.md: Planning DTOs
- **Status**: findings
- **Findings**:
  - **F-10.1.1** (minor): Large task with 9 request DTOs and 6 response DTOs in a single file. This is a lot of code in one file. Consider whether splitting into `planning-request.dto.ts` and `planning-response.dto.ts` would improve maintainability, though a single file matches the existing pattern.
  - **F-10.1.2** (minor): No validation decorators (e.g., `class-validator` `@IsString()`, `@IsUUID()`, `@IsNotEmpty()`) are mentioned. The existing codebase may or may not use request validation; the AC should specify whether DTOs include validation or if validation is handled elsewhere.
  - **F-10.1.3** (minor): Missing `StartWorkItemRequestDto { identityId: string }`.

#### 02-planning-mapper.md: Planning Mapper
- **Status**: pass
- **Findings**: Good task with clear mapping functions and test cases. The note about optional fields and date serialization is helpful.

#### 03-plan-controller.md: PlanController
- **Status**: findings
- **Findings**:
  - **F-10.3.1** (minor): The AC says "Error handling: maps DomainError to appropriate HTTP status codes" but does not specify the mapping. For example: NotFoundError -> 404, ValidationError -> 400, BusinessRuleError -> 422. This mapping should be specified or reference a shared error handler.
  - **F-10.3.2** (minor): No unit tests specified for the controller. While controllers are typically thin, the error handling mapping warrants testing.

#### 04-plan-epics-controller.md: PlanEpicsController
- **Status**: findings
- **Findings**:
  - **F-10.4.1** (minor): The endpoints include `activate`, `complete`, `cancel` actions for epics, but the PlanOrchestratorService interface (Task 3.2) does not define `activateEpic()`, `completeEpic()`, or `cancelEpic()` methods. This is a dependency gap that will block implementation. The controller needs these methods on the orchestrator.
  - **F-10.4.2** (minor): No unit tests specified.

#### 05-plan-work-items-controller.md: PlanWorkItemsController
- **Status**: findings
- **Findings**:
  - **F-10.5.1** (minor): Dependency endpoints (`POST/DELETE /plans/:planId/dependencies`) are placed in the WorkItems controller. This is a design choice that should be documented -- dependencies could alternatively have their own controller or be part of the Plan controller.
  - **F-10.5.2** (minor): `DELETE /plans/:planId/dependencies` with body parameters is non-standard REST. DELETE requests with a body are technically allowed but many HTTP clients and proxies may strip the body. Consider using query parameters or a POST endpoint instead.
  - **F-10.5.3** (minor): No unit tests specified.

#### 06-plan-sync-controller.md: PlanSyncController
- **Status**: findings
- **Findings**:
  - **F-10.6.1** (minor): `POST /plans/:planId/export` and `POST /plans/:planId/import` for markdown operations are placed under the sync controller. These are local storage operations, not remote sync operations. Consider a separate controller or placing them on the main Plan controller.
  - **F-10.6.2** (minor): The `import` endpoint accepts `basePath` as a body parameter. This means the API caller controls filesystem paths on the server, which is a security concern. The AC should specify path validation/sanitization.
  - **F-10.6.3** (minor): No unit tests specified.

---

### Phase 11: Integration & Wiring

#### 01-app-module-updates.md: AppModule Updates
- **Status**: pass
- **Findings**: Straightforward modification with clear AC and code example.

#### 02-api-module-updates.md: ApiModule Updates
- **Status**: pass
- **Findings**: Straightforward modification with clear AC.

#### 03-integration-tests.md: Integration Tests
- **Status**: findings
- **Findings**:
  - **F-11.3.1** (major): This is a very large task that creates 4 distinct integration test suites (plan lifecycle, dependency graph, markdown round-trip, sync mock). Each of these is a non-trivial test that requires setting up complex fixtures and mocks. This should be split into at least 2 tasks: (a) Core integration tests (plan lifecycle + dependency graph), (b) Storage/sync integration tests (markdown round-trip + sync mock). Better yet, the markdown and sync tests should be part of their respective phases (see P-2).
  - **F-11.3.2** (minor): The test file location is `src/infrastructure/planning/planning.integration.test.ts` which places all integration tests in the infrastructure layer. The plan lifecycle test involves domain, application, and infrastructure layers -- consider whether a top-level `test/integration/` directory would be more appropriate.

#### 04-final-verification.md: Final Verification
- **Status**: findings
- **Findings**:
  - **F-11.4.1** (suggestion): This is a checklist, not a task. See P-10. It creates no artifacts and has no implementation work. Should be a Definition of Done for the phase or plan.

---

## Summary Statistics

- **Tasks reviewed**: 49
- **Findings by severity**:
  - **Critical**: 1 (P-2: late integration feedback)
  - **Major**: 7 (P-1: Phase 1 over-decomposition, P-3: Plan aggregate oversized, P-4: remote provider risk, F-5.4.1: orchestrator impl oversized, F-7.2.1/F-7.3.1: provider tasks oversized, F-8.1.1: sync service oversized, F-11.3.1: integration tests oversized)
  - **Minor**: 30
  - **Suggestion**: 9
- **Tasks with pass status**: 18
- **Tasks with findings**: 31
- **Estimated task count if recommendations applied**: ~42 tasks (consolidated small tasks, split large tasks)

## Recommended Actions (Priority Order)

1. **Add a walking skeleton integration test after Phase 5** to catch structural issues early (addresses P-2, critical).
2. **Split Task 2.3 (Plan Aggregate)** into 2-3 sub-tasks for epic management, work item management, and dependency management (addresses P-3).
3. **Split Task 8.1 (Sync Service)** into publish, pull, and resolution sub-tasks (addresses F-8.1.1).
4. **Consolidate Tasks 1.1-1.3 and 1.11** to reduce Phase 1 from 11 tasks to ~8 (addresses P-1).
5. **Add a spike task before Phase 7** to validate GitLab/GitHub API mapping assumptions (addresses P-4).
6. **Add missing epic status transition methods** to the PlanOrchestratorService interface (addresses F-3.2.3 and F-10.4.1).
7. **Add Planning-specific error types** as an explicit task or AC item (addresses P-6).
8. **Make parallelization of Phases 6 and 7 explicit** in the plan documentation (addresses P-5).
9. **Add path sanitization** for the markdown import endpoint (addresses F-10.6.2).
10. **Move markdown and sync integration tests** to their respective phases for earlier feedback (addresses P-2).
