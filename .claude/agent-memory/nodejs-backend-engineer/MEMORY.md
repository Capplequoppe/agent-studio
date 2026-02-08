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
- Full project: 902 tests across 77 files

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

## Biome Lint
- Pre-existing info: `noUselessConstructor` in `value-object.base.test.ts` (not worth fixing)
- Use `// biome-ignore lint/style/useImportType: NestJS DI requires the actual class` for DI imports
