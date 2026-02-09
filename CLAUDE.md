# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agent Identity Manager - A NestJS-based API for managing AI agent identities, skills, subagents, sessions, and tasks. Uses the Claude Agent SDK for agent interactions.

## Commands

### Backend (root directory)
```bash
pnpm install              # Install dependencies
pnpm dev                  # Development mode with hot reload (tsx watch)
pnpm build                # TypeScript compilation
pnpm start                # Run production build
pnpm test                 # Run all tests (vitest)
pnpm test:watch           # Run tests in watch mode
vitest run src/path.test.ts  # Run a single test file
pnpm lint                 # Biome linting
pnpm format               # Biome formatting
pnpm check                # Biome check with auto-fix
pnpm typecheck            # TypeScript type checking only
```

### Frontend (frontend/ directory)
```bash
cd frontend && pnpm install  # Install frontend dependencies
pnpm dev                     # Vite dev server (port 5173)
pnpm build                   # Production build
```

## Architecture

### Clean Architecture with DDD

The project follows Clean Architecture and Domain-Driven Design patterns:

```
src/
├── domain/           # Core business logic (aggregates, entities, value objects)
├── infrastructure/   # External concerns (persistence, external services)
├── api/              # HTTP layer (controllers, DTOs, mappers)
└── app.module.ts     # NestJS root module
```

### Domain Layer (`src/domain/`)

Domain modules: `identity`, `skill`, `subagent`, `hook`, `session`, `task`

Each domain module follows a consistent structure:
- `*.aggregate.ts` / `*.entity.ts` - Domain entities extending `AggregateRoot<TId>` or `Entity<TId>`
- `*.factory.ts` - Factory functions for creating aggregates with validation
- `*.repository.ts` - Repository interface (port)
- `value-objects/` - Strongly-typed value objects extending `ValueObject<T>`
- `*.module.ts` - NestJS module definition

**Key DDD building blocks** (`src/domain/shared/`):
- `Result<T, E>` - Functional error handling (`ok()`, `err()`, `isOk()`, `isErr()`, `map()`, `flatMap()`, `combine()`)
- `ValueObject<T>` - Immutable value objects with equality
- `Entity<TId>` - Entities with identity
- `AggregateRoot<TId>` - Aggregate roots with versioning

### Infrastructure Layer (`src/infrastructure/`)

- **persistence/json/** - JSON file-based repositories implementing domain repository interfaces
- **session/** - Session management services
- **task/** - Task execution services
- **deploy/** - Deployment services

Repositories use dependency injection tokens defined in `persistence.constants.ts`.

### API Layer (`src/api/`)

- **controllers/** - NestJS controllers with Swagger decorators
- **dto/** - Request/Response DTOs with Swagger documentation
- **mappers/** - Bidirectional mappers between domain entities and DTOs

### Domain Relationships

- **Identity** - Top-level aggregate referencing SubAgents and Skills
- **SubAgent** - Agent configuration with Hooks, ToolLists, Model, PermissionMode, and Skill references
- **Skill** - Reusable capability with Hooks, optional SubAgent reference
- **Hook** - Lifecycle event handlers (attached to SubAgents or Skills)
- **Session** - Chat session with messages
- **Task** - Executable task with status tracking

## Template Adapter Pattern

The Planning Bounded Context uses the Template Adapter Pattern to support multiple markdown formats while maintaining the Open/Closed Principle.

### Architecture

**Domain Layer** (`src/domain/planning/`):
- `WorkItem` entity stores:
  - `body: WorkItemBody` - Generic markdown content
  - `metadata: WorkItemMetadata | undefined` - Template-specific structured data
  - `acceptanceCriteria: string[]` - Synced to remote systems
- `getExecutionPlanMetadata()` convenience method for backward compatibility

**Application Layer** (`src/application/planning/`):
- `MarkdownTemplate` interface - Port for template adapters
- `ParsedWorkItem` interface - Data structure for parsed work items

**Infrastructure Layer** (`src/infrastructure/planning/templates/`):
- `GenericTemplateAdapter` - Basic title + body + criteria format
- `ExecutionPlanTemplateAdapter` - Rich format with files, test cases, notes
- `TemplateRegistry` - Runtime template selection and registration

### Configuration

Configure default template in `.env`:
```
PLAN_TEMPLATE=execution-plan  # Options: generic, execution-plan
```

### Adding New Templates

1. Create adapter implementing `MarkdownTemplate`:
```typescript
export class JiraTemplateAdapter implements MarkdownTemplate {
  readonly templateType = 'jira';

  parseWorkItem(content: string): ParsedWorkItem | null {
    // Parse Jira-style markdown
  }

  generateWorkItem(workItem: WorkItem, taskNumber: string): string {
    // Generate Jira-style markdown
  }
}
```

2. Register in `TemplateRegistry` constructor:
```typescript
this.register(new JiraTemplateAdapter());
```

3. Use via `PLAN_TEMPLATE=jira`

No changes needed to domain, storage, or API layers!

### Migration

For existing plans, run:
```bash
tsx scripts/migrate-work-items-to-templates.ts
```

This migrates legacy format (files, testCases as direct properties) to new format (body + metadata).

## Code Style

- Uses Biome for linting/formatting (single quotes, semicolons, 2-space indent)
- Strict TypeScript with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`
- NestJS decorators with `emitDecoratorMetadata`
- ES modules with `.js` extensions in imports
- Tests co-located with source files (`*.test.ts`)

## API

- Runs on port 3005
- Swagger docs: http://localhost:3005/swagger
- CORS enabled for frontend (ports 5173, 3005)
