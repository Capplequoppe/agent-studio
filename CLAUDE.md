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

Domain modules: `identity`, `skill`, `subagent`, `hook`, `session`, `task`, `planning`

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
- **Plan** - Execution plan aggregate with Epics, WorkItems, and Dependencies

## Dependency Tracking

The Planning Bounded Context includes comprehensive dependency tracking for work items, enabling teams to identify unblocked tasks and visualize dependency graphs.

### Features

- **Dependency Management**: Add and remove dependencies between work items
- **Circular Dependency Detection**: Prevents cycles in the dependency graph
- **Unblocked Query**: Find work items ready to be worked on (no incomplete blockers)
- **Dependency Graph**: Visualize all work items and their relationships
- **Blocked Status**: Check if a specific work item is blocked
- **Transitive Blockers**: Get complete chain of work items blocking another

### API Endpoints

```
GET /api/plans/:id/unblocked-items         # Get work items with no incomplete blockers
GET /api/plans/:id/dependency-graph        # Get complete dependency graph (nodes + edges)
GET /api/plans/:id/work-items/:id/blocked  # Check if work item is blocked
GET /api/plans/:id/work-items/:id/blockers # Get all transitive blockers
```

### Domain Model

**Value Objects**:
- `Dependency` - Represents a dependency relationship (fromId → toId)
- `DependencyGraph` - Computed graph structure with nodes (work items + blocked status) and edges (dependencies)

**Aggregate Methods** (Plan):
- `addDependency(from, to)` - Add dependency with circular detection
- `removeDependency(from, to)` - Remove dependency
- `getDependencyGraph()` - Compute dependency graph with blocked status
- `getUnblockedWorkItems()` - Find work items ready to work on
- `isWorkItemBlocked(workItemId)` - Check if specific work item is blocked
- `getTransitiveBlockers(workItemId)` - Get complete blocker chain

### Markdown Export

Plans export dependencies as a "Dependency Graph" section in markdown:

```markdown
## Dependency Graph

### Work Item: Feature A (✅ Unblocked)
- Status: completed

### Work Item: Feature B (🚫 Blocked)
- Status: in_progress
- **Depends on:** Feature A
```

### Remote Sync

Dependencies sync to GitLab/GitHub as:
- **Issue Links** - Dependencies represented as "blocks" relationships
- **Labels** - Blocked work items get `status::blocked` label
- **Atomic Operations** - Label updates use add_labels/remove_labels for race-free updates

### Observability

Dependency tracking includes comprehensive observability:
- **Metrics** (Prometheus): Query duration, error rates, graph size, average blocker depth
- **Structured Logging** (Winston): Query operations with correlation IDs, sensitive data redaction
- **Endpoints**: `GET /metrics` for Prometheus scraping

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

## Remote Provider Configuration

The Planning Bounded Context supports synchronization with external issue trackers (GitLab, GitHub). Remote providers are optional and only registered when configured.

### Environment Variables

Configure remote providers in `.env` file (copy from `.env.example`):

```bash
# GitLab Configuration (optional)
GITLAB_BASE_URL=https://gitlab.com  # Or self-hosted URL
GITLAB_TOKEN=glpat-xxxxxxxxxxxxxxxxxxxx

# GitHub Configuration (optional)
GITHUB_TOKEN=ghp_1234567890123456789012345678901234567890
```

### Token Requirements

**SECURITY WARNING**: Never commit tokens to the repository!

#### GitLab
- **Minimum length**: 20 characters
- **Required scopes**: `api` (read/write API access)
- **Format**: Typically starts with `glpat-` for personal access tokens

#### GitHub
- **Format validation**: Must start with `ghp_` (personal access token) or `ghs_` (server token)
- **Minimum length**: 36 characters after prefix
- **Required scopes**: `repo` (read/write repository access)

### Configuration Validation

The application validates token format on startup (fail-fast principle):
- Invalid tokens cause startup failure with clear error messages
- Empty or missing tokens are allowed (providers won't be registered)
- Configuration validation runs automatically via `@nestjs/config`

### Development Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Add your personal tokens to `.env`:
   ```bash
   GITLAB_TOKEN=your-gitlab-token-here
   GITHUB_TOKEN=your-github-token-here
   ```

3. Start the application:
   ```bash
   pnpm dev
   ```

4. Verify providers are registered (check startup logs):
   ```
   [INFO] GitLab provider registered
   [INFO] GitHub provider registered
   ```

### Production Deployment

**DO NOT use `.env` files in production!**

Use a secrets manager:
- **AWS**: AWS Secrets Manager
- **GCP**: GCP Secret Manager
- **Azure**: Azure Key Vault
- **Self-hosted**: HashiCorp Vault

Example AWS Secrets Manager configuration:
```typescript
// Production configuration loads secrets from AWS Secrets Manager
const secretsClient = new SecretsManager({ region: process.env.AWS_REGION });
const secret = await secretsClient.getSecretValue({ SecretId: 'agent-manager/gitlab-token' }).promise();
```

### Token Rotation Procedure

Rotate tokens quarterly or per organization policy:

1. **Generate new token** in GitLab/GitHub:
   - GitLab: Settings → Access Tokens → Create personal access token
   - GitHub: Settings → Developer settings → Personal access tokens → Generate new token

2. **Update secrets manager** with new token:
   ```bash
   # AWS example
   aws secretsmanager update-secret \
     --secret-id agent-manager/gitlab-token \
     --secret-string "new-token-value"
   ```

3. **Restart application** to pick up new token:
   ```bash
   # Kubernetes example
   kubectl rollout restart deployment agent-manager
   ```

4. **Verify sync works** with new token:
   ```bash
   # Test sync endpoint
   curl -X POST http://localhost:3005/api/plans/{planId}/sync \
     -H "Content-Type: application/json" \
     -d '{"provider": "gitlab", "projectId": "123"}'
   ```

5. **Remove old token** from secrets manager (after 24-48 hours)

6. **Revoke old token** in GitLab/GitHub

### Security Best Practices

- ✅ Use separate tokens per environment (dev/staging/prod)
- ✅ Use separate tokens per team member (for development)
- ✅ Rotate tokens quarterly or when team members leave
- ✅ Grant minimum required scopes only
- ✅ Monitor token usage via provider audit logs
- ✅ Use secrets manager in production (never `.env` files)
- ❌ Never commit tokens to version control
- ❌ Never share tokens via chat/email
- ❌ Never use production tokens in development

### Troubleshooting

#### Startup fails with "Configuration validation failed"

**Cause**: Invalid token format in `.env`

**Solution**:
- Check token format matches requirements (see Token Requirements above)
- Ensure token has no trailing whitespace
- Verify token is not expired in GitLab/GitHub

#### Provider not registered (no logs at startup)

**Cause**: Token is empty or missing in `.env`

**Solution**:
- Add token to `.env` file
- Ensure `.env` file is in project root
- Restart application with `pnpm dev`

#### Sync fails with 401 Unauthorized

**Cause**: Token is invalid or expired

**Solution**:
- Generate new token in GitLab/GitHub
- Update `.env` with new token
- Restart application

#### Sync fails with 403 Forbidden

**Cause**: Token lacks required permissions

**Solution**:
- Regenerate token with required scopes:
  - GitLab: `api` scope
  - GitHub: `repo` scope
- Update `.env` with new token
- Restart application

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
