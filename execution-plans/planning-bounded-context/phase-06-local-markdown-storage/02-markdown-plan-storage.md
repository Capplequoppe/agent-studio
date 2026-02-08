# Task 6.2: MarkdownPlanStorage

## Title

Implement MarkdownPlanStorage (LocalPlanStorage)

## Description

Implement the `LocalPlanStorage` interface that reads and writes Plans as markdown directory trees on the filesystem, using `MarkdownParser` for format conversion.

## Files

- `src/infrastructure/planning/local/markdown-plan-storage.ts`
- `src/infrastructure/planning/local/markdown-plan-storage.test.ts`

## Acceptance Criteria

- [x] Implements `LocalPlanStorage` interface
- [x] `save(plan, basePath)`:
  - Creates directory structure: `basePath/README.md`, `basePath/phase-NN-slug/README.md`, `basePath/phase-NN-slug/NN-task-slug.md`
  - Phase directories ordered by epic order
  - Task files numbered by position
  - Cleans up old files matching the naming pattern (`NN-*.md`, `phase-NN-*/`) that are not in the current plan. Does **not** delete unrecognized files (e.g., user-created notes) to prevent accidental data loss.
- [x] **Path validation**: All `basePath` parameters must be validated to prevent path traversal attacks. Reject paths containing `..`, absolute paths outside the project root, and paths pointing to sensitive directories. Implement a `validateBasePath(basePath: string)` guard.
- [x] `load(basePath)`:
  - Reads directory structure
  - Parses README.md and task files
  - Reconstitutes Plan aggregate
  - Returns `Result<Plan, DomainError>`
- [x] `exists(basePath)`: checks if directory and README.md exist
- [x] `delete(basePath)`: removes directory recursively
- [x] Directory name slugification from titles
- [x] Tests use temporary directories

## Test Cases

```typescript
describe('MarkdownPlanStorage', () => {
  it('should save plan as markdown directory tree')
  it('should load plan from markdown directory')
  it('should round-trip plan -> save -> load')
  it('should handle empty plan')
  it('should check existence')
  it('should delete plan directory')
})
```

## DDD / Clean Architecture / SOLID

- **Adapter**: Implements LocalPlanStorage port
- **SRP**: Only handles filesystem operations for plans
- **DIP**: Implements domain-defined interface
