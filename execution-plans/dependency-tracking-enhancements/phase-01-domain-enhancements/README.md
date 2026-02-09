# Phase 1: Domain Layer Enhancements

## Status
📋 **Not Started**

## Overview

Enhance the domain layer with capabilities to query unblocked work items, generate dependency graphs, and validate work item state transitions based on blocker completion status.

## Goals

- Add methods to Plan aggregate for querying unblocked work items
- Create DependencyGraph value object for structured graph representation
- Enhance WorkItem entity with blocker-aware validation rules
- Maintain DDD principles with rich domain model

## Tasks

### 01 - Add Unblocked Query Methods to Plan Aggregate
**File**: `01-unblocked-query-methods.md`

Add methods to Plan aggregate to query work items based on dependency completion status.

**Status**: 📋 Not Started

---

### 02 - Enhanced WorkItem Status Validation
**File**: `02-workitem-status-validation.md`

Add domain rules to prevent starting work items with incomplete blockers.

**Status**: 📋 Not Started

---

### 03 - Dependency Graph Value Object
**File**: `03-dependency-graph-value-object.md`

Create value object to represent dependency graph structure for queries.

**Status**: 📋 Not Started

---

## Dependencies

- None (this is the foundation phase)

## Acceptance Criteria

- ✅ Plan aggregate has `getUnblockedWorkItems()` method
- ✅ Plan aggregate has `isWorkItemBlocked()` method
- ✅ Plan aggregate has `getTransitiveBlockers()` method
- ✅ Plan aggregate has `getDependencyGraph()` method
- ✅ WorkItem validates blockers before status transitions
- ✅ DependencyGraph value object exists with query methods
- ✅ All domain tests pass
- ✅ No cyclic dependencies allowed
- ✅ Domain logic is pure (no infrastructure concerns)

## DDD Principles Applied

- **Rich Domain Model**: Domain entities encapsulate business rules and validation
- **Value Objects**: DependencyGraph is immutable with value-based equality
- **Aggregate Boundaries**: Plan aggregate maintains consistency of dependencies
- **Domain Events**: Events emitted for dependency state changes
- **Ubiquitous Language**: Methods use business terminology (blocked, unblocked, transitive)

## Notes

- This phase focuses purely on domain logic
- All new methods should be testable without infrastructure
- Keep dependency queries within Plan aggregate boundary
- DependencyGraph is a value object, not an entity
