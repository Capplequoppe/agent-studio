# Enhanced Dependency Tracking & Unblocked Item Queries

## Status
📋 **Planning** - Not Started

## Overview

This execution plan enhances the existing dependency tracking implementation in the Planning Bounded Context to enable concurrent work on unblocked tasks and provide better visibility into dependency graphs.

## Context

The Planning Bounded Context already has basic dependency tracking (adding/removing dependencies, circular dependency detection, getBlockers/getBlockedBy queries). However, it lacks:

- Query capabilities for unblocked work items
- Dependency graph visualization
- Automatic status management (auto-unblocking when dependencies complete)
- Enhanced domain rules for dependency-aware state transitions
- Remote provider dependency synchronization

## Goals

1. **Enable concurrent work**: Allow teams to work on multiple unblocked tasks simultaneously
2. **Improve visibility**: Provide dependency graph visualization and queries
3. **Automate workflow**: Automatically unblock work items when dependencies complete
4. **Maintain genericity**: Keep implementation provider-agnostic (GitLab, GitHub, Jira, etc.)
5. **Follow principles**: Adhere to DDD, SOLID, Clean Architecture, and Clean Code practices

## Architecture Approach

- **Domain Layer**: Add query methods for unblocked items, dependency graph value object, enhanced validation rules
- **Application Layer**: Define port interfaces for dependency queries, extend orchestrator service
- **Infrastructure Layer**: Implement query services, enhance markdown representation, add provider sync
- **API Layer**: Expose REST endpoints for dependency graph queries and unblocked items
- **Event-Driven**: Use domain events for automatic unblocking when dependencies complete

## Phases

### Phase 1: Domain Layer Enhancements
**Focus**: Core domain logic for querying unblocked items and dependency graphs

**Tasks**: 3
- Add unblocked query methods to Plan aggregate
- Enhanced WorkItem status validation with blocker checks
- Create DependencyGraph value object

**Status**: 📋 Not Started

---

### Phase 2: Application Layer Enhancements
**Focus**: Port interfaces and orchestration for dependency queries

**Tasks**: 2
- Add DependencyQueryService port interface
- Extend PlanOrchestratorService with dependency queries

**Status**: 📋 Not Started

---

### Phase 3: Infrastructure Layer Enhancements
**Focus**: Concrete implementations and external integrations

**Tasks**: 3
- Implement DependencyQueryService
- Enhance markdown export for dependencies
- Remote provider dependency sync (GitLab, GitHub)

**Status**: 📋 Not Started

---

### Phase 4: API Layer Enhancements
**Focus**: REST endpoints for external clients

**Tasks**: 2
- Add dependency query endpoints
- Enhanced dependency DTOs and mappers

**Status**: 📋 Not Started

---

### Phase 5: Event-Driven Auto-Unblocking
**Focus**: Automatic workflow management via domain events

**Tasks**: 2
- Domain events for dependency state changes
- Event listener for auto-unblocking

**Status**: 📋 Not Started

---

### Phase 6: Integration & Documentation
**Focus**: End-to-end testing and system integration

**Tasks**: 2
- Walking skeleton test for dependency workflow
- Update documentation and module wiring

**Status**: 📋 Not Started

---

## Success Criteria

- ✅ Can query for unblocked work items with all blockers completed
- ✅ Can retrieve full dependency graph structure
- ✅ Can get topological execution order
- ✅ Work items cannot start with incomplete blockers (domain validation)
- ✅ Work items automatically unblock when dependencies complete
- ✅ Dependencies sync to GitLab/GitHub issue links
- ✅ All functionality works regardless of provider support
- ✅ All existing tests pass (no regressions)
- ✅ Comprehensive test coverage for new features
- ✅ Documentation updated

## Design Principles

1. **Keep it simple**: Dependencies are basic relationships (A depends on B), avoid over-engineering
2. **Provider-agnostic**: Core functionality works even if provider doesn't support dependencies
3. **Additive changes**: All changes are backward compatible, no breaking changes
4. **Query-focused**: Most new code is read-only queries, minimal core domain changes
5. **Event-driven**: Loose coupling via domain events for automatic behaviors

## Dependencies

This execution plan builds on:
- Existing Planning Bounded Context implementation
- Template Adapter Pattern (completed)
- Domain event infrastructure
- Remote provider abstractions (GitLab, GitHub)

## Estimated Complexity

**Medium** - Builds on solid existing foundation with well-designed Dependency value object and Plan aggregate methods.

## Total Tasks

**14 tasks** across 6 phases

## Notes

- Dependencies are already implemented at the domain level (Dependency VO, Plan methods)
- Focus is on enhancing queries, visualization, and automation
- Event-driven auto-unblocking is optional and can be deferred if needed
- Remote provider sync depends on provider API capabilities
