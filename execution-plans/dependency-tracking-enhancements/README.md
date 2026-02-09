# Enhanced Dependency Tracking & Unblocked Item Queries

## Status
⚠️ **Revised After Expert Review** - Ready for Implementation

> **Expert Panel Review Completed**: 2026-02-09
> **Review Mode**: Agent Team (collaborative debate, 4 experts)
> **Verdict**: MAJOR REVISIONS REQUIRED - 18 accepted findings applied
> **Review Summary**: See `reviews/SUMMARY.md` for complete details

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

**Tasks**: 1 ~~(was 2)~~
- ~~Add DependencyQueryService port interface~~ **ELIMINATED** (Finding C-3: Redundant abstraction)
- Extend PlanOrchestratorService with dependency queries

**Status**: 📋 Not Started

---

### Phase 3: Infrastructure Layer Enhancements
**Focus**: Concrete implementations and external integrations

**Tasks**: 4 ~~(was 3)~~
- ~~Implement DependencyQueryService~~ **ELIMINATED** (Finding C-3: Redundant abstraction)
- Enhance markdown export for dependencies
- Remote provider dependency sync (GitLab, GitHub)
- **NEW**: Configure Remote Provider Secrets Management (Finding C-6)
- **NEW**: Implement Observability for Dependency Tracking (Finding C-7) **P0 BLOCKER**

**Status**: 📋 Not Started

---

### Phase 4: API Layer Enhancements
**Focus**: REST endpoints for external clients

**Tasks**: 2
- Add dependency query endpoints
- Enhanced dependency DTOs and mappers

**Status**: 📋 Not Started

---

### ~~Phase 5: Event-Driven Auto-Unblocking~~ **DEFERRED TO v2.0**
**Focus**: ~~Automatic workflow management via domain events~~ **REMOVED FROM MVP**

**Tasks**: ~~2~~ **0 (Finding C-8: UNANIMOUS expert consensus - remove from MVP)**
- ~~Domain events for dependency state changes~~ **Deferred**
- ~~Event listener for auto-unblocking~~ **Deferred**

**Status**: ❌ **DEFERRED** - Removed from MVP due to scope creep + UX ambiguity (logging-only provides 0% user value)

**Rationale**: All experts unanimously agreed that Phase 5 adds 30% operational overhead without user-facing behavior. Event infrastructure should only be implemented when full auto-unblocking (with status transitions or notifications) is in scope.

---

### Phase 5: Integration & Documentation ~~(was Phase 6)~~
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

**14 tasks** ~~across 6 phases~~ → **13 tasks across 5 phases** (after expert review revisions)
- **Eliminated**: 3 tasks (Phase 2 Task 1, Phase 3 Task 1, Phase 5 entirely)
- **Added**: 2 tasks (Phase 3: secrets management, observability)

## Notes

- Dependencies are already implemented at the domain level (Dependency VO, Plan methods)
- Focus is on enhancing queries, visualization, and automation
- ~~Event-driven auto-unblocking is optional and can be deferred if needed~~ **Deferred to v2.0 per expert review**
- Remote provider sync depends on provider API capabilities

## Expert Review Findings Applied

**Review Date**: 2026-02-09 | **Review Mode**: Agent Team (4 experts) | **Full Report**: `reviews/SUMMARY.md`

### Critical Findings Accepted (8/9)

| # | Finding | Status | Impact |
|---|---------|--------|--------|
| C-1 | Dependency Semantics Inconsistency | ✅ ACCEPTED | Standardize `fromId`/`toId` across all docs |
| C-2 | Value Object SRP Violation | ✅ ACCEPTED | Remove algorithms from DependencyGraph VO |
| C-3 | Redundant Abstraction Layer | ✅ ACCEPTED | Eliminate IDependencyQueryService (Tasks 2.1, 3.1) |
| C-4 | Race Condition (TOCTOU) | ✅ ACCEPTED | Add re-validation + concurrency protection |
| C-5 | API Direction Ambiguity | ✅ ACCEPTED | Fix DTO documentation |
| C-6 | Missing Secrets Management | ✅ ACCEPTED | Add Task 3.4 (secrets/vault config) |
| C-7 | Observability P0 Blocker | ✅ ACCEPTED | Add Task 3.5 (metrics/alerts) **MANDATORY** |
| C-8 | Scope Creep + UX Ambiguity | ✅ ACCEPTED | Remove Phase 5 from MVP |
| C-9 | MVP Boundary Unclear | ❌ REJECTED | User wants all phases as essential |

### Major Findings Accepted (7/29 reviewed)

| # | Finding | Status | Impact |
|---|---------|--------|--------|
| M-2 | N+1 Query Pattern | ✅ ACCEPTED | Optimize sync, add debouncing |
| M-3 | Missing Caching Strategy | ✅ ACCEPTED | Add memoization (1-min TTL) |
| M-4 | No Performance Testing | ✅ ACCEPTED | Add benchmarks (20/100/500 items) |
| M-7 | Aggregate Boundary Ambiguity | ✅ ACCEPTED | Document Plan owns all validation |
| M-9 | API Endpoint Over-Engineering | ✅ ACCEPTED | Reduce from 4 to 2 endpoints |
| M-12 | Missing Diamond Dependency Tests | ✅ ACCEPTED | Add diamond pattern tests |
| M-14 | Missing API Pagination | ✅ ACCEPTED | Add pagination to collections |

### Rejected Findings

- **M-1**: No feature flags needed (user decision)
- **M-5**: Use standard deployment (user decision)

### Estimated Impact

- **Tasks eliminated**: 3 (Phase 2.1, Phase 3.1, Phase 5 entirely)
- **Tasks added**: 2 (secrets management, observability)
- **Net task change**: -1 task (14 → 13)
- **Additional effort**: ~20-25 hours (caching, perf tests, observability, secrets)
- **Saved effort**: ~8-12 hours (Phase 5 removal)
- **Net effort**: ~10-15 hours additional
