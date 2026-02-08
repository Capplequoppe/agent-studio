# Task 7.2: GitLabPlanProvider

## Title

Implement GitLabPlanProvider

## Description

Implement the `RemotePlanProvider` for GitLab. Maps Plans to GitLab milestones (for epics) and issues (for work items). Uses the GitLab REST API.

## Files

- `src/infrastructure/planning/remote/gitlab-plan-provider.ts`
- `src/infrastructure/planning/remote/gitlab-plan-provider.test.ts`

## Acceptance Criteria

- [x] Implements `RemotePlanProvider` interface
- [x] `providerType: 'gitlab'`
- [x] Mapping strategy:
  - Epic -> GitLab Milestone (title, description)
  - WorkItem -> GitLab Issue (title, description, labels for status/priority)
  - Dependencies -> Issue links or references in description
- [x] API operations (via configurable base URL and token):
  - `publishEpic`: Create/update GitLab milestone
  - `pullEpic`: Fetch milestone data
  - `publishWorkItem`: Create/update GitLab issue
  - `pullWorkItem`: Fetch issue data
  - `updateWorkItemStatus`: Update issue state (open/closed) and labels
  - `publishPlan`: Publish all epics and work items
  - `pullPlan`: Pull all milestones and issues for a project
- [x] Error handling: wrap API errors in `DomainError`
- [x] Tests use mocked HTTP client (no actual API calls)
- [x] Configurable via environment variables or constructor params

## Test Cases

```typescript
describe('GitLabPlanProvider', () => {
  it('should publish epic as milestone')
  it('should pull epic from milestone')
  it('should publish work item as issue')
  it('should pull work item from issue')
  it('should update work item status')
  it('should handle API errors')
  it('should handle 401 Unauthorized')
  it('should handle 429 Rate Limited with retry-after')
  it('should paginate through milestones')
  it('should paginate through issues')
  it('should timeout on slow API responses')
})
```

## Additional Notes

Use a shared HTTP client utility (not bare `fetch`) with:
- **Configurable request timeout** (default: 30 seconds)
- **Pagination handling**: GitLab paginates at 20 items per page; use the `x-next-page` header to iterate
- **Error handling for common HTTP status codes**: 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Rate Limited (with retry-after), 500 Internal Server Error
- **Configuration via `RemoteProviderConfig`** from Task 7.0 (not raw `process.env`)

The focus should be on correct data mapping between domain and GitLab API formats.

## DDD / Clean Architecture / SOLID

- **Adapter**: Implements RemotePlanProvider port for GitLab
- **SRP**: Only handles GitLab API interactions
- **DIP**: Implements domain-defined interface
