# Task 7.0: Configuration & Secrets Management

## Title

Set up centralized configuration for remote provider secrets

## Description

Introduce `@nestjs/config` and a typed configuration service for managing API tokens and remote provider settings. This is a prerequisite for all remote provider implementations to ensure secrets are handled securely and consistently.

## Files

- `src/infrastructure/config/config.module.ts`
- `src/infrastructure/config/remote-provider.config.ts`
- `.env.example`

## Acceptance Criteria

- [x] Install `@nestjs/config` package
- [x] Create `.env.example` with all required environment variables:
  ```
  # Remote Provider Configuration (optional - providers only registered when token is set)
  GITLAB_TOKEN=
  GITLAB_BASE_URL=https://gitlab.com
  GITHUB_TOKEN=
  ```
- [x] Create `RemoteProviderConfig` typed configuration class:
  ```typescript
  interface RemoteProviderConfig {
    gitlab: { token: string | undefined; baseUrl: string };
    github: { token: string | undefined };
  }
  ```
- [x] Create `ConfigModule` that loads and validates environment variables
- [x] Export config for use by PlanningModule and remote providers
- [x] Add `.env` to `.gitignore` if not already present
- [x] Unit test: config loads correctly with and without tokens set

## DDD / Clean Architecture / SOLID

- **Infrastructure Concern**: Configuration is an infrastructure detail
- **SRP**: Centralized configuration management
- **Security**: Secrets never hardcoded, loaded from environment
