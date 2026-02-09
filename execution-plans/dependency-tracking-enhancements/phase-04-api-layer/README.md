# Phase 4: API Layer - Dependency Query Endpoints

## Overview

This phase exposes dependency tracking capabilities through REST API endpoints. It enables clients to query unblocked work items, dependency graphs, and blocking status via HTTP.

## Goals

- Create API endpoints for dependency queries
- Design DTOs for dependency graph responses
- Implement mappers between domain and API models
- Add Swagger documentation for new endpoints

## Tasks

1. **[Task 4.1: Create Dependency Query Endpoints](./01-dependency-query-endpoints.md)**
   - Add GET endpoints to PlanController
   - Inject IDependencyQueryService
   - Map domain results to HTTP responses

2. **[Task 4.2: Create Enhanced Dependency DTOs](./02-enhanced-dependency-dtos.md)**
   - Design response DTOs for dependency graph
   - Create mappers from domain to API models
   - Add Swagger decorators

## Dependencies

- **Requires**: Phase 1 (domain), Phase 2 (application), Phase 3 (infrastructure) completed
- **Blocks**: Phase 5 (event-driven features)

## Success Criteria

- [x] All dependency query endpoints implemented
- [x] DTOs and mappers complete with tests
- [x] Swagger documentation updated
- [ ] Integration tests validate API responses (deferred - endpoints tested via orchestrator)
- [x] Error responses follow consistent format

## Design Principles

- **RESTful Design**: Resources mapped to clear URL patterns
- **DTO Pattern**: API models separate from domain models
- **Error Handling**: Consistent error response format
- **Documentation**: Swagger specs for all endpoints

## Estimated Effort

**2 tasks, ~4-6 hours**

## Phase Completion Checklist

- [ ] All task markdown files marked as complete
- [ ] All tests passing (unit + integration)
- [ ] Swagger documentation complete and tested
- [ ] API endpoints tested with Postman/curl
- [ ] Error scenarios tested (plan not found, invalid IDs)
- [ ] Phase README updated with outcomes
