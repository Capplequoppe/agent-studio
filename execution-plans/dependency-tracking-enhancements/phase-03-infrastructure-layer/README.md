# Phase 3: Infrastructure Layer - Persistence and Sync

## Overview

This phase implements infrastructure adapters for dependency tracking, including query service implementation, markdown export enhancements, and remote provider synchronization updates.

## Goals

- Implement dependency query service adapter
- Enhance markdown export to include dependency graph visualization
- Update remote provider sync to handle dependency blocking rules
- Maintain separation between infrastructure and domain logic

## Tasks

1. **[Task 3.1: Implement Dependency Query Service](./01-implement-dependency-query-service.md)**
   - Create concrete implementation of IDependencyQueryService
   - Delegate to PlanOrchestrator
   - Wire up in PlanningModule

2. **[Task 3.2: Enhance Markdown Export with Dependency Graph](./02-enhance-markdown-export.md)**
   - Add dependency graph section to markdown format
   - Export blocked/unblocked status per work item
   - Include transitive dependency visualization

3. **[Task 3.3: Update Remote Provider Sync for Dependencies](./03-remote-provider-sync.md)**
   - Sync dependency relationships to remote issues
   - Map blocked status to issue labels or fields
   - Handle validation errors during sync (blocked items can't be started)

## Dependencies

- **Requires**: Phase 1 (domain enhancements), Phase 2 (application layer) completed
- **Blocks**: Phase 4 (API endpoints), Phase 5 (event-driven features)

## Success Criteria

- [ ] DependencyQueryService implementation complete and wired up
- [ ] Markdown export includes dependency graph section
- [ ] Remote provider sync handles dependency relationships
- [ ] All infrastructure tests passing
- [ ] Integration tests validate end-to-end dependency workflows

## Design Principles

- **Adapters**: Infrastructure implements ports defined in application layer
- **Persistence Ignorance**: Domain objects unaware of storage mechanism
- **Separation of Concerns**: Infrastructure details isolated from business logic

## Estimated Effort

**3 tasks, ~8-10 hours**

## Phase Completion Checklist

- [ ] All task markdown files marked as complete
- [ ] All tests passing (unit + integration)
- [ ] Code review completed (ensure no domain logic leakage)
- [ ] Markdown export tested with real plans
- [ ] Remote sync tested with mocked providers
- [ ] Phase README updated with outcomes
