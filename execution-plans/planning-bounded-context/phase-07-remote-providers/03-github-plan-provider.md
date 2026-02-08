# Task 7.3: GitHubPlanProvider

## Title

Implement GitHubPlanProvider

## Description

Implement the `RemotePlanProvider` for GitHub. Maps Plans to GitHub milestones (for epics) and issues (for work items). Uses the GitHub REST API.

## Files

- `src/infrastructure/planning/remote/github-plan-provider.ts`
- `src/infrastructure/planning/remote/github-plan-provider.test.ts`

## Acceptance Criteria

- [x] Implements `RemotePlanProvider` interface
- [x] `providerType: 'github'`
- [x] Mapping strategy:
  - Epic -> GitHub Milestone (title, description)
  - WorkItem -> GitHub Issue (title, body, labels for priority, milestone for epic)
  - Dependencies -> Referenced issues in body
- [x] API operations (via configurable token):
  - `publishEpic`: Create/update GitHub milestone
  - `pullEpic`: Fetch milestone data
  - `publishWorkItem`: Create/update GitHub issue
  - `pullWorkItem`: Fetch issue data
  - `updateWorkItemStatus`: Update issue state (open/closed) and labels
  - `publishPlan`: Publish all epics and work items
  - `pullPlan`: Pull all milestones and issues for a repo
- [x] Error handling: wrap API errors in `DomainError`
- [x] Tests use mocked HTTP client
- [x] projectId format: `owner/repo` (validate format on construction)
- [x] **HTTP client resilience**: Use shared HTTP client with configurable timeout (default: 30s), Link header pagination, and error handling for 401/403/404/429/500 status codes
- [x] Configuration via `RemoteProviderConfig` from Task 7.0

## Test Cases

```typescript
describe('GitHubPlanProvider', () => {
  it('should publish epic as milestone')
  it('should pull epic from milestone')
  it('should publish work item as issue')
  it('should pull work item from issue')
  it('should update work item status')
  it('should handle API errors')
})
```

## DDD / Clean Architecture / SOLID

- **Adapter**: Implements RemotePlanProvider port for GitHub
- **SRP**: Only handles GitHub API interactions
- **DIP**: Implements domain-defined interface
