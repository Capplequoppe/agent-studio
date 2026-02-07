# Phase 7: Remote Providers

## Status: Not Started

## Overview

Set up configuration management, then implement the remote provider registry and concrete providers for GitLab and GitHub. These adapters handle API interactions for syncing Plans with external issue tracking systems.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 7.0 | `00-config-secrets-setup.md` | Configuration & secrets management setup | Not Started |
| 7.1 | `01-remote-provider-registry.md` | RemoteProviderRegistry | Not Started |
| 7.2 | `02-gitlab-plan-provider.md` | GitLabPlanProvider | Not Started |
| 7.3 | `03-github-plan-provider.md` | GitHubPlanProvider | Not Started |

## Dependencies

- Phase 3: Application Layer Ports (RemotePlanProvider interface)

## Files Created

- `src/infrastructure/planning/remote/remote-provider-config.ts`
- `.env.example` (updated with planning-related vars)
- `src/infrastructure/planning/remote/remote-provider-registry.ts` + test
- `src/infrastructure/planning/remote/gitlab-plan-provider.ts` + test
- `src/infrastructure/planning/remote/github-plan-provider.ts` + test

## Verification

- @nestjs/config integrated with typed RemoteProviderConfig
- Provider registry correctly routes to correct provider
- Providers handle API interactions with resilience (timeout, pagination, error handling)
- All tests pass (including auth error, rate limiting, timeout scenarios)
