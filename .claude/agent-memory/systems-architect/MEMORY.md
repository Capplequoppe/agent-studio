# Systems Architect - Agent Memory

## Project Context
- NestJS backend with DDD/Clean Architecture
- Planning Bounded Context with dependency tracking features
- Strong emphasis on SOLID, Clean Code, and architectural purity

## Review Patterns

### Dependency Direction Semantics
- Existing implementation: `addDependency(from, to)` means "from depends on to" (to blocks from)
- Dependency VO: `fromId` = dependent, `toId` = blocker
- This is correct semantics: dependency flows FROM dependent TO blocker
- Watch for documentation that reverses this (common error in graph theory contexts)

### Value Object Boundaries
- Value objects must be immutable data structures with value-based equality
- NO algorithms or complex behavior in value objects
- Graph traversal (BFS, DFS, hasPath) belongs in domain services or aggregates
- If VO has methods beyond getters and equals(), it's likely a design smell
- Example violation: DependencyGraph.hasPath() - should be Plan.hasPath(graph)

### YAGNI and Abstraction Layers
- Question every port/adapter: is there genuine need for multiple implementations?
- Red flags for unnecessary abstraction:
  - Service that just delegates to another service
  - Port with single implementation and no plan for alternatives
  - "Future flexibility" without concrete requirements
- Existing orchestrators can be extended rather than creating parallel service hierarchies

### Aggregate Boundaries
- ALL validation must flow through aggregate root
- Entities within aggregate should not have complex validation logic
- Clear documentation needed: which class owns which invariants
- Watch for validation split between root and entities (common DDD mistake)

### Event-Driven Architecture
- Events should have immediate business value (not just logging)
- Don't build event infrastructure speculatively
- All aggregate changes should emit events (not just some)
- Event names: {Entity}{Action}Event (e.g., WorkItemCompletedEvent)

### API Endpoint Design
- Minimize endpoints, maximize information per endpoint
- Avoid redundant endpoints that return subsets of richer endpoints
- Graph endpoints can replace multiple single-purpose endpoints
- Measure actual client usage before adding specialized queries

### Performance Considerations
- Document expected scale (N work items, M dependency depth)
- Set performance SLAs for query methods
- Recursive traversal needs visited set for cycles
- Memoization should be explicit, not "future optimization"

## Common Architectural Smells

1. **Semantic Inconsistency**: Different parts of code/docs use opposite direction terminology
2. **Fat Value Objects**: VOs with algorithms instead of data
3. **Abstraction for Abstraction's Sake**: Ports with no genuine variability
4. **Aggregate Boundary Blur**: Validation split between root and entities
5. **Premature Event Infrastructure**: Events without actual event-driven behavior
6. **API Explosion**: Many narrow endpoints instead of few rich ones

## Review Severity Ratings

- **Critical**: Violates fundamental DDD/SOLID principles, will cause bugs, requires redesign
- **Major**: Impacts maintainability, performance, or clarity significantly
- **Minor**: Improvement opportunity, doesn't block implementation
- **Suggestion**: Optional enhancement, nice-to-have

## Consensus Building

- Reach out to DevOps for operational/performance concerns
- Reach out to QA for testing complexity and coverage
- Reach out to Product for value delivery and scope management
- Build on their findings, challenge severity ratings constructively
- Document consensus in final report

## Key Principles Applied

### DDD
- Aggregates enforce invariants
- Value objects are immutable data
- Domain services for algorithms that don't belong to entities
- Ubiquitous language consistency
- Bounded context boundaries

### SOLID
- Single Responsibility: One reason to change
- Open/Closed: Extend through composition, not modification
- Liskov Substitution: Subtypes must honor contracts
- Interface Segregation: Focused interfaces
- Dependency Inversion: Depend on abstractions

### Clean Architecture
- Dependency rule: dependencies point inward
- Layer separation: domain, application, infrastructure, API
- Ports & Adapters: genuine boundary crossing
- Testability through abstractions

## Lessons from This Review

1. Existing implementation is correct - verify semantics before criticizing
2. Value objects with algorithms are major code smell
3. YAGNI applies to abstraction layers too
4. Phase 5 event infrastructure had no business value (just logging)
5. 4 API endpoints when 2 suffice is over-engineering
6. Documentation must match implementation semantics exactly
