# ADR 003: Template Adapter Pattern for Markdown Formats

## Status
Accepted

## Context
The Planning Bounded Context needed to support multiple markdown template formats (execution plans, Jira, Azure DevOps) without violating the Open/Closed Principle. The original implementation had execution-plan-specific fields hardcoded in the WorkItem entity.

## Decision
Implement the Template Adapter Pattern:
1. Generic core: WorkItem stores `body` (freeform markdown) + `metadata` (template-specific data)
2. Template abstraction: `MarkdownTemplate` interface for parsing/generation
3. Concrete adapters: `GenericTemplateAdapter`, `ExecutionPlanTemplateAdapter`
4. Registry: `TemplateRegistry` for runtime template selection

## Consequences

### Benefits
- **Open/Closed Principle**: New templates added without modifying existing code
- **Separation of Concerns**: Template logic isolated from domain
- **Flexibility**: Runtime template switching
- **Backward Compatibility**: Legacy formats migrate automatically

### Trade-offs
- Additional abstraction layer
- Migration required for existing data
- Template-specific data less type-safe (stored in Record<string, unknown>)

## Alternatives Considered
1. **Template-specific entities**: Rejected (violates DRY, rigid)
2. **Strategy pattern with inheritance**: Rejected (tight coupling to domain)
3. **Plugin system**: Over-engineered for current needs

## References
- Execution Plan: `execution-plans/planning-bounded-context/`
- Implementation: `src/infrastructure/planning/templates/`
- Tests: `src/infrastructure/planning/__tests__/template-integration.test.ts`
