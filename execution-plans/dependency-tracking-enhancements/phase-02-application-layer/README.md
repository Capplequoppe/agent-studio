# Phase 2: Application Layer - Dependency Query Services

## Status
📋 **Not Started** | **Tasks**: 1 ~~(was 2)~~

> **Expert Review Changes**: Task 2.1 eliminated (Finding C-3 - Redundant abstraction)

## Overview

This phase extends the application layer with query methods on the Plan Orchestrator to expose dependency tracking capabilities to the API layer. It bridges domain logic with use cases for querying unblocked work items and dependency graphs.

## Goals

- ~~Create port (interface) for dependency query service~~ **ELIMINATED** (Finding C-3)
- Extend plan orchestrator with dependency query methods ✅
- Maintain clean separation between application and domain layers
- Enable API layer to query dependencies without accessing domain directly

## Tasks

~~1. **[Task 2.1: Create Dependency Query Service Port](./01-dependency-query-service-port.md)** ❌ ELIMINATED~~
   - ~~Define IDependencyQueryService interface~~
   - **Eliminated by Finding C-3 (Critical)**: Redundant abstraction layer that duplicates PlanOrchestratorService functionality. YAGNI violation.

1. **[Task 2.2: Extend Plan Orchestrator with Dependency Queries](./02-extend-plan-orchestrator.md)** ✅ ONLY TASK
   - Add query methods directly to PlanOrchestratorService interface (was PlanOrchestrator)
   - Delegate to Plan aggregate domain methods
   - Return domain types (WorkItem[], DependencyGraph)
   - Controllers inject PlanOrchestratorService directly (no separate query service)

## Dependencies

- **Requires**: Phase 1 (domain enhancements) completed
- **Blocks**: Phase 4 (API layer endpoints)

## Success Criteria

- [ ] IDependencyQueryService port defined
- [ ] PlanOrchestrator exposes dependency query methods
- [ ] All methods return Result types with proper error handling
- [ ] Comprehensive unit tests for orchestrator methods
- [ ] No direct domain access from future API layer

## Design Principles

- **Ports & Adapters**: Query service is a port, implementations are adapters
- **Application Services**: Orchestrator coordinates domain logic, doesn't contain business rules
- **Dependency Flow**: Application layer depends on domain, not vice versa

## Estimated Effort

**1 task, ~2-3 hours** ~~(was 2 tasks, ~4-6 hours)~~

**Effort saved**: ~2-3 hours (redundant service layer eliminated)

## Phase Completion Checklist

- [ ] All task markdown files marked as complete
- [ ] All tests passing (unit tests for orchestrator)
- [ ] Code review completed (ensure no business logic in application layer)
- [ ] Phase README updated with outcomes
