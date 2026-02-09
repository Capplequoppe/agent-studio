# Task 3.4: Configure Remote Provider Secrets Management

## Status
✅ **Completed** - 2026-02-09

> **Added by Expert Review**: Finding C-6 (Critical) - DevOps Engineer
> **Priority**: HIGH - Required before Task 3.3 (Remote Provider Sync)
> **Commit**: 93a2376

## Description

Implement secure configuration and secrets management for remote provider API tokens (GitLab, GitHub). The system currently lacks a strategy for storing and validating sensitive credentials, creating security risks in production deployments.

This task establishes secure token storage, configuration validation, and rotation procedures following security best practices.

## Acceptance Criteria

- [ ] `RemoteProviderConfig` uses @nestjs/config for centralized configuration
- [ ] API tokens stored securely:
  - Development: `.env` file (never committed)
  - Production: Vault/secrets manager integration (AWS Secrets Manager, HashiCorp Vault, etc.)
- [ ] Configuration validation with class-validator
  - Required fields marked with decorators
  - Token format validation (minimum length, pattern)
  - Provider-specific validation (GitLab URL format, GitHub token prefix)
- [ ] Environment-specific configuration:
  - `.env.example` with placeholder tokens
  - `.env.development` for local dev
  - Production uses external secrets manager
- [ ] Token rotation procedures documented
  - How to update tokens without downtime
  - Rollback strategy if new token fails
- [ ] Security best practices documented:
  - Never commit tokens to repository
  - Use separate tokens per environment
  - Rotate tokens quarterly (or per org policy)
  - Revoke tokens when team members leave
- [ ] Configuration module provides typed config interface
- [ ] All tests pass with configuration validation

## Implementation Details

### Configuration Structure

```typescript
// src/infrastructure/planning/remote/config/remote-provider.config.ts
import { registerAs } from '@nestjs/config';
import { IsString, IsUrl, MinLength, IsOptional, Matches } from 'class-validator';

export class RemoteProviderConfigSchema {
  @IsOptional()
  @IsUrl({ require_tld: false })
  gitlabUrl?: string;

  @IsOptional()
  @IsString()
  @MinLength(20, { message: 'GitLab token must be at least 20 characters' })
  gitlabToken?: string;

  @IsOptional()
  @IsString()
  @Matches(/^gh[ps]_[a-zA-Z0-9]{36,}$/, { message: 'GitHub token must start with ghp_ or ghs_' })
  githubToken?: string;
}

export default registerAs('remoteProvider', () => ({
  gitlab: {
    url: process.env.GITLAB_URL || 'https://gitlab.com',
    token: process.env.GITLAB_TOKEN,
  },
  github: {
    token: process.env.GITHUB_TOKEN,
  },
}));
```

### Environment Variables

```env
# .env.example (committed to repository)
# GitLab Configuration
GITLAB_URL=https://gitlab.com
GITLAB_TOKEN=your-gitlab-token-here

# GitHub Configuration
GITHUB_TOKEN=your-github-token-here
```

### Secrets Manager Integration (Production)

```typescript
// src/infrastructure/planning/remote/config/secrets-manager.service.ts
import { Injectable } from '@nestjs/common';
import { SecretsManager } from 'aws-sdk'; // or @google-cloud/secret-manager, etc.

@Injectable()
export class SecretsManagerService {
  private readonly client: SecretsManager;

  constructor() {
    // Initialize secrets manager client for production
    if (process.env.NODE_ENV === 'production') {
      this.client = new SecretsManager({ region: process.env.AWS_REGION });
    }
  }

  async getSecret(secretName: string): Promise<string> {
    if (process.env.NODE_ENV !== 'production') {
      // In dev, fall back to environment variables
      return process.env[secretName] || '';
    }

    const response = await this.client.getSecretValue({ SecretId: secretName }).promise();
    return response.SecretString || '';
  }
}
```

### Configuration Validation

```typescript
// src/infrastructure/planning/planning.module.ts
import { ConfigModule } from '@nestjs/config';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import remoteProviderConfig, { RemoteProviderConfigSchema } from './remote/config/remote-provider.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [remoteProviderConfig],
      validate: (config: Record<string, any>) => {
        const validatedConfig = plainToClass(RemoteProviderConfigSchema, config, {
          enableImplicitConversion: true,
        });
        const errors = validateSync(validatedConfig, {
          skipMissingProperties: false,
        });

        if (errors.length > 0) {
          throw new Error(`Configuration validation failed: ${errors.toString()}`);
        }
        return validatedConfig;
      },
    }),
    // ... rest of imports
  ],
})
export class PlanningModule {}
```

## Test Cases

### Test: Configuration Validation

1. **Given** invalid GitLab token (too short)
   - **When** application starts
   - **Then** throws configuration validation error

2. **Given** invalid GitHub token (wrong prefix)
   - **When** application starts
   - **Then** throws configuration validation error

3. **Given** missing required configuration
   - **When** remote sync is attempted
   - **Then** logs warning and skips sync (graceful degradation)

### Test: Secrets Manager Integration

1. **Given** production environment
   - **When** configuration is loaded
   - **Then** secrets fetched from secrets manager, not environment variables

2. **Given** secrets manager unavailable
   - **When** configuration is loaded
   - **Then** falls back to environment variables with warning log

## Files to Create

- `/src/infrastructure/planning/remote/config/remote-provider.config.ts`
- `/src/infrastructure/planning/remote/config/remote-provider-config.schema.ts`
- `/src/infrastructure/planning/remote/config/secrets-manager.service.ts` (optional, for production)
- `.env.example` (update with remote provider tokens)

## Files to Modify

- `/src/infrastructure/planning/planning.module.ts` (add ConfigModule with validation)
- `/src/infrastructure/planning/remote/gitlab/gitlab-provider.adapter.ts` (inject ConfigService)
- `/src/infrastructure/planning/remote/github/github-provider.adapter.ts` (inject ConfigService)
- `README.md` (document environment variables)

## Additional Notes

- **Security Priority**: This is a critical security task. Tokens must NEVER be committed to the repository.
- **Development Workflow**: Developers should copy `.env.example` to `.env` and add their personal tokens.
- **Production Deployment**: Use secrets manager (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) for production deployments.
- **Token Permissions**: Document minimum required permissions for GitLab/GitHub tokens:
  - GitLab: `api` scope (read/write access to API)
  - GitHub: `repo` scope (read/write access to repositories)
- **Token Rotation**: Implement graceful token rotation by accepting multiple tokens during transition period.
- **Monitoring**: Log configuration loading success/failure (without exposing token values).

## Token Rotation Procedure

1. **Generate new token** in GitLab/GitHub
2. **Update secrets manager** with new token (keep old token as fallback)
3. **Deploy application** - should use new token
4. **Verify sync works** with new token
5. **Remove old token** from secrets manager
6. **Revoke old token** in GitLab/GitHub

## Security Checklist

Before marking this task complete:

- [ ] Tokens never appear in logs (redacted or masked)
- [ ] `.env` file is in `.gitignore`
- [ ] `.env.example` has placeholder values only
- [ ] Configuration validation runs on startup
- [ ] Invalid tokens cause startup failure (fail-fast)
- [ ] Token rotation procedure tested
- [ ] Documentation includes security warnings

## How This Contributes to the Overall Plan

This task is a **prerequisite for Task 3.3 (Remote Provider Sync)**. Without secure token management, the remote sync feature cannot be deployed to production safely.

Addresses **Finding C-6 (Critical)** from DevOps Expert review: "Phase 3.3 requires API tokens but has no secure configuration strategy. Risk of hardcoded credentials or insecure storage."

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Clean Architecture
- **Infrastructure Concern**: Configuration and secrets management belong in infrastructure layer
- **Dependency Inversion**: Application layer depends on ConfigService interface, not concrete implementation
- **Framework Independence**: Use @nestjs/config, but secrets manager integration is pluggable

### Clean Code
- **Fail Fast**: Invalid configuration causes startup failure, not runtime errors
- **Explicit Configuration**: Use typed config schema with validation
- **Security by Default**: Production requires secrets manager, development uses .env

### SOLID Principles
- **Single Responsibility**: SecretsManagerService only handles secret retrieval
- **Open/Closed**: Can add new secret providers (AWS, GCP, Vault) without modifying existing code
- **Dependency Inversion**: Depend on ConfigService abstraction, not concrete secrets storage
