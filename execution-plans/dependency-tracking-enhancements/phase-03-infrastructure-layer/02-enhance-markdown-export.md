# Task 3.2: Enhance Markdown Export with Dependency Graph

## Status
✅ **Completed** - 2026-02-09

> **Commit**: 4abb6e4

## Description

Extend the markdown export functionality to include a dependency graph visualization section showing work item dependencies, blocked status, and transitive relationships. This makes dependency tracking visible in human-readable markdown format.

## Acceptance Criteria

- [ ] Markdown parser/generator updated to include dependency graph section
  - New section: `## Dependency Graph` after work items section
  - Format includes work item ID, title, status, blocked status
  - Shows direct blockers for each work item
  - Includes legend explaining notation
- [ ] Dependency graph section is optional (graceful handling if missing on import)
- [ ] MarkdownPlanStorage updated to generate graph during export
  - Uses Plan.getDependencyGraph() method
  - Includes isBlocked status per work item
  - Lists direct blockers by ID and title
- [ ] Import functionality preserves dependencies (already supported via Dependency entities)
- [ ] Round-trip test validates graph section preservation
- [ ] Example format documented in markdown parser

## Markdown Format Example

```markdown
## Dependency Graph

### Work Items

- **WI-001** Setup (completed) - ✅ Unblocked
- **WI-002** Implementation (in-progress) - ✅ Unblocked
  - Depends on: WI-001 (Setup)
- **WI-003** Testing (todo) - 🚫 Blocked
  - Depends on: WI-002 (Implementation)

### Legend
- ✅ Unblocked: All blockers completed
- 🚫 Blocked: One or more blockers incomplete
```

## Test Cases

### Test: Export with dependencies
1. **Given** plan with work items A, B, C where C depends on B depends on A
   - **When** exporting to markdown
   - **Then** graph section shows blocking relationships and status

2. **Given** plan with no dependencies
   - **When** exporting to markdown
   - **Then** graph section shows all items as unblocked

3. **Given** plan with mixed completed/incomplete blockers
   - **When** exporting to markdown
   - **Then** graph shows correct blocked/unblocked status

### Test: Import with graph section
1. **Given** markdown with dependency graph section
   - **When** importing plan
   - **Then** dependencies are preserved (graph section is informational)

2. **Given** markdown without dependency graph section (old format)
   - **When** importing plan
   - **Then** import succeeds (graceful degradation)

### Test: Round-trip preservation
1. **Given** plan with complex dependencies
   - **When** export → import → export
   - **Then** dependency relationships are preserved

## Files to Modify

- `/src/infrastructure/persistence/markdown/markdown-parser.ts`
- `/src/infrastructure/persistence/markdown/markdown-parser.test.ts`
- `/src/infrastructure/persistence/markdown/markdown-plan-storage.ts`
- `/src/infrastructure/persistence/markdown/markdown-plan-storage.test.ts`

## Additional Notes

- Graph section is generated from domain data during export
- Import ignores graph section (dependencies come from Dependency entities)
- Use emoji indicators (✅/🚫) for visual clarity
- Format is human-readable first, machine-parseable second
- Include work item titles for readability
- List only direct blockers (avoid clutter from transitive dependencies)
- Follow existing markdown parser patterns for graceful degradation
- Leverage Plan.getDependencyGraph() method from Phase 1
- Use DependencyGraphNode.isBlocked for status determination

## How This Contributes to the Overall Plan

This enhancement:
- Makes dependency tracking visible in markdown plans
- Enables manual review of blocking relationships
- Supports debugging of dependency issues
- Provides documentation of work item dependencies
- Complements API-based dependency visualization

Without this, dependencies are hidden in data structures and not visible when reviewing markdown plans.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Domain-Driven Design
- **Infrastructure Layer**: Markdown format is implementation detail
- **Domain Independence**: Domain model unaware of markdown representation

### Clean Architecture
- **Separation of Concerns**: Presentation format separate from domain logic
- **Persistence Ignorance**: Domain aggregate doesn't know about markdown

### Clean Code
- **Readability**: Markdown format optimized for human consumption
- **Graceful Degradation**: Import handles missing sections
- **Single Responsibility**: Parser focuses on format, storage coordinates export

### SOLID Principles
- **Single Responsibility**: Parser handles format, storage handles orchestration
- **Open/Closed**: New sections can be added without modifying existing parser logic
- **Dependency Inversion**: Storage depends on domain abstractions (Plan aggregate)
