# Agent Identity Manager - Backend Engineering Notes

## Project Architecture
- NestJS backend with DDD/Clean Architecture, Biome linting, vitest tests
- Strict TypeScript with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`
- ES modules with `.js` extensions in imports
- Tests co-located with source files (`*.test.ts`)

## Key TypeScript Patterns

### exactOptionalPropertyTypes
When calling methods with optional properties (e.g., `{ title?: PlanTitle }`), you CANNOT pass `undefined` explicitly. Instead, build the object conditionally:
```typescript
// WRONG: const details = { title, description: input.description }; // title may be undefined
// RIGHT:
const details: { title?: PlanTitle } = {};
if (title !== undefined) { details.title = title; }
```

### noUncheckedIndexedAccess
Array access returns `T | undefined`. Use guard + early return instead of non-null assertions:
```typescript
const item = array[0];
expect(item).toBeDefined();
if (!item) return;
// now item is typed as T
```

## Result Pattern
- `Result<T, E>` with `ok()`, `err()`, `isOk()`, `isErr()`
- Aggregate methods return `Result<Plan, DomainError>`
- Repository methods return `Promise<Plan | null>` for queries
- `getPlan`, `getAllPlans`, `deletePlan` return values directly (not Result)
- Other orchestrator methods return `Result<Plan, DomainError>`

## DI Tokens
- `PLAN_REPOSITORY` in `persistence.constants.ts`
- `WORK_ITEM_TASK_BRIDGE`, `PLAN_ORCHESTRATOR_SERVICE` in `planning.constants.ts`

## Domain Errors
- `AggregateNotFoundError(aggregateType, aggregateId)` - for "not found"
- `BusinessRuleError(ruleName, message)` - for domain rule violations
- `ValidationError`, `InvalidIdError`, `InvalidLengthError`, etc. - for input validation

## Test Counts
- Phase 5 total: 54 tests (bridge: 13, listener: 4, orchestrator: 33, skeleton: 4)
- Phase 6 Task 6.1: 64 tests (markdown parser)
- Phase 6 Task 6.2: 31 tests (markdown plan storage)
- Phase 7 total: 56 tests (config: 9, registry: 6, gitlab: 20, github: 21)
- Phase 8 total: 28 tests (publish: 10, pull: 7, sync: 3, conflict: 8)
- Full project: 986 tests across 82 files

## MarkdownParser (Phase 6)
- Pure functions (not a class) at `src/infrastructure/planning/local/markdown-parser.ts`
- Status mapping: epic (draft/active/completed/cancelled) <-> markdown (Not Started/In Progress/Done/Cancelled)
- Work item status mapping: adds Ready, Failed, Blocked beyond epic statuses
- `generatePhaseReadme` takes `(epic, phaseNumber, workItems)` -- phaseNumber is explicit, not derived from epic.order
- `generateTaskFile` takes `(workItem, taskNumber)` -- taskNumber like "1.1" is passed explicitly
- `noUncheckedIndexedAccess` also applies to regex match results: `match?.[1]` instead of `match[1]`

## MarkdownPlanStorage (Phase 6, Task 6.2)
- Class at `src/infrastructure/planning/local/markdown-plan-storage.ts` implements `LocalPlanStorage`
- `validateBasePath()` exported as standalone function for reuse; rejects `..`, paths outside cwd, sensitive dirs (.git, node_modules, src, dist, .env, .ssh, .aws, .config)
- Test temp dirs must be inside project root (not `os.tmpdir()`) because path validation checks `process.cwd()`
- `fs.readdir` with `{ withFileTypes: true }` returns `Dirent[]` -- import `type { Dirent }` from `node:fs` for explicit typing
- Cleanup only removes files matching known patterns (phase-NN-*/, NN-*.md); unrecognized files preserved
- `.test-tmp-plans/` added to `.gitignore` for safety

## Remote Providers (Phase 7)
- `@nestjs/config` installed, `AppConfigModule` at `src/infrastructure/config/config.module.ts`
- `RemoteProviderConfigService` loads GITLAB_TOKEN, GITLAB_BASE_URL, GITHUB_TOKEN from env
- `RemoteProviderRegistry` is a simple Map-based injectable service
- `HttpClient` at `src/infrastructure/planning/remote/http-client.util.ts` wraps fetch with timeout, error mapping, injectable fetchFn for testing
- HTTP error types: `HttpAuthError`, `HttpNotFoundError`, `HttpRateLimitError`, `HttpServerError`, `HttpTimeoutError`, `HttpClientError`
- GitLab: Epic->Milestone, WorkItem->Issue, status/priority as labels (`status::X`, `priority::X`), pagination via `x-next-page` header
- GitHub: Epic->Milestone, WorkItem->Issue, status/priority as labels (`status: X`, `priority: X`), pagination via Link header
- GitHub uses `number` field (not `id`) for remote refs to milestones/issues
- `publishPlan`/`pullPlan` return `Result<Plan, DomainError>` (not `BusinessRuleError`) because aggregate methods return `DomainError`
- `pullPlan` is stubbed -- deferred to Phase 8 sync service
- `RequestInfo` type not available in Node -- use `string | URL | Request` for fetch mock params
- Acceptance criteria embedded in issue/milestone description via `## Acceptance Criteria` markdown section

## Sync Service (Phase 8)
- `PlanSyncServiceImpl` at `src/infrastructure/planning/sync/plan-sync.service.impl.ts`
- Dependencies: `PlanRepository` (`PLAN_REPOSITORY`), `RemoteProviderRegistry` (`REMOTE_PROVIDER_REGISTRY`), `EventEmitter2`
- `publishToRemote`: iterates epics then work items, skips entities without `hasLocalChanges`, saves after EACH entity (per-entity atomicity), emits `PlanSyncedEvent` if any published
- `pullFromRemote`: iterates entities with `remoteRef`, uses `markRemotelyModified()` to detect conflicts, saves in batches (after all epics, after all work items)
- `sync`: publishes first, then pulls, returns combined `SyncResult`
- `resolveConflict`: finds entity by ID (epic or work item), validates `hasConflict`, 'local' marks synced, 'remote' fetches latest and applies
- TypeScript strict mode: `findById` returns `Plan | null`, use `const loadedPlan = ...` then `let plan: Plan = loadedPlan` after null check to avoid type widening with `let`
- Explicit type annotation `Result<Plan, DomainError>` needed on `updateEpic`/`updateWorkItem` calls inside loops to prevent circular inference (`TS7022`)

## Biome Lint
- Pre-existing info: `noUselessConstructor` in `value-object.base.test.ts` (not worth fixing)
- Use `// biome-ignore lint/style/useImportType: NestJS DI requires the actual class` for DI imports
