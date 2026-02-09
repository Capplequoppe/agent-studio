# Phase 3: Infrastructure Layer - Persistence and Sync

## Status
📋 **Not Started** | **Tasks**: 4 ~~(was 3)~~

> **Expert Review Changes**:
> - Task 3.1 eliminated (Finding C-3 - Redundant abstraction)
> - Task 3.4 added (Finding C-6 - Secrets management) **HIGH PRIORITY**
> - Task 3.5 added (Finding C-7 - Observability) **P0 BLOCKER**

## Overview

This phase implements infrastructure adapters for dependency tracking, including markdown export enhancements, remote provider synchronization, secure configuration management, and comprehensive observability.

## Goals

- ~~Implement dependency query service adapter~~ **ELIMINATED** (Finding C-3)
- Enhance markdown export to include dependency graph visualization ✅
- Update remote provider sync to handle dependency blocking rules ✅
- **Configure secure secrets management for API tokens** ✨ NEW (Finding C-6)
- **Implement observability infrastructure (metrics, logging, alerts)** ✨ NEW P0 (Finding C-7)
- Maintain separation between infrastructure and domain logic

## Tasks

~~1. **[Task 3.1: Implement Dependency Query Service](./01-implement-dependency-query-service.md)** ❌ ELIMINATED~~
   - **Eliminated by Finding C-3 (Critical)**: Redundant abstraction. Query methods added directly to PlanOrchestratorService in Phase 2.

1. **[Task 3.2: Enhance Markdown Export with Dependency Graph](./02-enhance-markdown-export.md)**
   - Add dependency graph section to markdown format
   - Export blocked/unblocked status per work item
   - Include transitive dependency visualization

2. **[Task 3.3: Update Remote Provider Sync for Dependencies](./03-remote-provider-sync.md)**
   - Sync dependency relationships to remote issues
   - Map blocked status to issue labels or fields
   - Handle validation errors during sync (blocked items can't be started)
   - **Requires Task 3.4 (secrets) before production deployment**

3. **[Task 3.4: Configure Remote Provider Secrets Management](./04-configure-secrets-management.md)** ✨ NEW
   - **Priority**: HIGH - Required before Task 3.3
   - **Added by Finding C-6 (Critical)**: No secure token storage strategy
   - Implement @nestjs/config with validation
   - Use vault/secrets manager for production
   - Document token rotation procedures

4. **[Task 3.5: Implement Observability for Dependency Tracking](./05-implement-observability.md)** ✨ NEW **P0 BLOCKER**
   - **Priority**: **P0 BLOCKER** - Mandatory before Phase 4 deployment
   - **Added by Finding C-7 (Critical)**: Cannot deploy without observability
   - **Consensus**: All 4 experts agreed this is deployment blocker
   - Metrics: query latency, validation failures, sync errors
   - Structured logging with correlation IDs
   - Alerting: latency thresholds, failure rates
   - Dashboards: adoption, performance, errors

## Dependencies

- **Requires**: Phase 1 (domain enhancements), Phase 2 (application layer) completed
- **Blocks**: Phase 4 (API endpoints), Phase 5 (event-driven features)

## Success Criteria

- [ ] ~~DependencyQueryService implementation complete and wired up~~ ELIMINATED
- [ ] Markdown export includes dependency graph section
- [ ] Remote provider sync handles dependency relationships
- [ ] **Secrets management configured with validation** ✨ NEW
- [ ] **Observability infrastructure deployed (P0 BLOCKER)** ✨ NEW
- [ ] **Metrics endpoint accessible at `/metrics`** ✨ NEW
- [ ] **Dashboard imported into Grafana** ✨ NEW
- [ ] All infrastructure tests passing
- [ ] Integration tests validate end-to-end dependency workflows

## Design Principles

- **Adapters**: Infrastructure implements ports defined in application layer
- **Persistence Ignorance**: Domain objects unaware of storage mechanism
- **Separation of Concerns**: Infrastructure details isolated from business logic
- **Security by Default**: Secrets never committed, validated on startup ✨ NEW
- **Observability First**: Production readiness requires metrics/alerts ✨ NEW

## Estimated Effort

**4 tasks, ~18-23 hours** ~~(was 3 tasks, ~8-10 hours)~~

**Breakdown**:
- Task 3.2 (Markdown): ~3-4 hours
- Task 3.3 (Remote Sync): ~6-8 hours
- Task 3.4 (Secrets): ~3-4 hours ✨ NEW
- Task 3.5 (Observability): ~5-6 hours ✨ NEW **P0**

**Net change**: +2 tasks, +10-13 hours (but eliminates -2-3 hours from Task 3.1)

## Phase Completion Checklist

- [ ] All task markdown files marked as complete
- [ ] All tests passing (unit + integration)
- [ ] Code review completed (ensure no domain logic leakage)
- [ ] Markdown export tested with real plans
- [ ] Remote sync tested with mocked providers
- [ ] Phase README updated with outcomes
