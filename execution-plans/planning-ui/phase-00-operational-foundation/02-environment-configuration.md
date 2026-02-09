# Task 0.2: Environment Configuration Strategy

## Status
✅ **Complete** (2026-02-09)

## Description

Define and implement a robust environment configuration strategy using `.env` files and Vite's environment variable system. This addresses **Critical Finding C-20** (Missing Environment Configuration) and ensures the application can run correctly in local, development, staging, and production environments.

Environment configuration includes:
- API base URLs for backend services
- Feature flags for progressive rollout
- Observability service credentials (Sentry DSN)
- Build-time constants
- Environment-specific behavior (logging levels, debug mode)

## Acceptance Criteria

- [x] `.env.example` file created with all required variables documented
- [x] `.env.development` file created for local development (gitignored)
- [x] `.env.staging` file created for staging environment (gitignored)
- [x] `.env.production` file created for production environment (gitignored)
- [x] `.gitignore` updated to exclude `.env.*` files (except `.env.example`)
- [x] `vite.config.ts` configured to load environment-specific files
- [x] Type-safe environment variable access via `src/config/env.ts`
- [x] Runtime validation of required environment variables (fail-fast on startup)
- [ ] Documentation added to README.md explaining how to set up environment files
- [x] CI/CD pipeline configured to use environment variables from GitHub Secrets
- [x] All hardcoded URLs replaced with environment variables

## Implementation Steps

### 1. Create `.env.example` Template

Create `frontend/.env.example`:

```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:3005/api/v1

# Observability
VITE_SENTRY_DSN=https://examplePublicKey@o0.ingest.sentry.io/0
VITE_SENTRY_ENVIRONMENT=development

# Feature Flags
VITE_FEATURE_KANBAN_BOARD=true
VITE_FEATURE_DEPENDENCY_GRAPH=true
VITE_FEATURE_SYNC=true

# Build Configuration
VITE_APP_VERSION=$npm_package_version

# Debug Mode
VITE_DEBUG_MODE=true
```

### 2. Create Environment-Specific Files

**`frontend/.env.development`** (local development):
```bash
VITE_API_BASE_URL=http://localhost:3005/api/v1
VITE_SENTRY_DSN=  # Empty in development (no error tracking)
VITE_SENTRY_ENVIRONMENT=development
VITE_FEATURE_KANBAN_BOARD=true
VITE_FEATURE_DEPENDENCY_GRAPH=true
VITE_FEATURE_SYNC=true
VITE_DEBUG_MODE=true
```

**`frontend/.env.staging`** (staging environment):
```bash
VITE_API_BASE_URL=https://api-staging.example.com/api/v1
VITE_SENTRY_DSN=https://examplePublicKey@o0.ingest.sentry.io/0
VITE_SENTRY_ENVIRONMENT=staging
VITE_FEATURE_KANBAN_BOARD=true
VITE_FEATURE_DEPENDENCY_GRAPH=true
VITE_FEATURE_SYNC=true
VITE_DEBUG_MODE=false
```

**`frontend/.env.production`** (production environment):
```bash
VITE_API_BASE_URL=https://api.example.com/api/v1
VITE_SENTRY_DSN=https://examplePublicKey@o0.ingest.sentry.io/0
VITE_SENTRY_ENVIRONMENT=production
VITE_FEATURE_KANBAN_BOARD=true
VITE_FEATURE_DEPENDENCY_GRAPH=false  # Deferred to post-MVP
VITE_FEATURE_SYNC=true
VITE_DEBUG_MODE=false
```

### 3. Update `.gitignore`

Add to `frontend/.gitignore`:

```gitignore
# Environment Variables
.env
.env.local
.env.*.local
.env.development
.env.staging
.env.production

# Keep example file
!.env.example
```

### 4. Create Type-Safe Environment Config

Create `frontend/src/config/env.ts`:

```typescript
/**
 * Type-safe environment variable access with runtime validation
 */

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENVIRONMENT: 'development' | 'staging' | 'production';
  readonly VITE_FEATURE_KANBAN_BOARD: string;
  readonly VITE_FEATURE_DEPENDENCY_GRAPH: string;
  readonly VITE_FEATURE_SYNC: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_DEBUG_MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * Validated environment configuration
 */
export const env = {
  api: {
    baseUrl: import.meta.env.VITE_API_BASE_URL,
  },
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT,
  },
  features: {
    kanbanBoard: import.meta.env.VITE_FEATURE_KANBAN_BOARD === 'true',
    dependencyGraph: import.meta.env.VITE_FEATURE_DEPENDENCY_GRAPH === 'true',
    sync: import.meta.env.VITE_FEATURE_SYNC === 'true',
  },
  app: {
    version: import.meta.env.VITE_APP_VERSION || 'unknown',
    debugMode: import.meta.env.VITE_DEBUG_MODE === 'true',
  },
} as const;

/**
 * Validate required environment variables on startup
 * Fails fast if required variables are missing
 */
export function validateEnv(): void {
  const required: (keyof ImportMetaEnv)[] = [
    'VITE_API_BASE_URL',
    'VITE_SENTRY_ENVIRONMENT',
  ];

  const missing = required.filter((key) => !import.meta.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}\n` +
      'Please copy .env.example to .env.development and fill in the values.'
    );
  }

  // Validate API base URL format
  try {
    new URL(env.api.baseUrl);
  } catch {
    throw new Error(
      `Invalid VITE_API_BASE_URL: ${env.api.baseUrl}\n` +
      'Must be a valid URL (e.g., http://localhost:3005/api/v1)'
    );
  }

  console.log('[ENV] Environment configuration validated:', {
    apiBaseUrl: env.api.baseUrl,
    sentryEnvironment: env.sentry.environment,
    features: env.features,
  });
}
```

### 5. Call Validation on App Startup

Update `frontend/src/main.tsx`:

```typescript
import { validateEnv } from './config/env';

// Validate environment configuration before rendering
validateEnv();

// ... rest of app initialization
```

### 6. Update Vite Configuration

Update `frontend/vite.config.ts`:

```typescript
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(process.env.npm_package_version),
    },
    server: {
      port: 5173,
      proxy: {
        // Proxy API requests in development to avoid CORS
        '/api': {
          target: env.VITE_API_BASE_URL || 'http://localhost:3005',
          changeOrigin: true,
        },
      },
    },
  };
});
```

### 7. Update API Client to Use Environment Variables

Update `frontend/src/api/planning-client.ts`:

```typescript
import axios from 'axios';
import { env } from '../config/env';

export const planningClient = axios.create({
  baseURL: env.api.baseUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});
```

### 8. Configure CI/CD Environment Variables

Update `.github/workflows/frontend-ci.yml`:

```yaml
- name: Build (Staging)
  working-directory: ./frontend
  env:
    VITE_API_BASE_URL: ${{ secrets.STAGING_API_URL }}
    VITE_SENTRY_DSN: ${{ secrets.SENTRY_DSN }}
    VITE_SENTRY_ENVIRONMENT: staging
  run: pnpm build

- name: Build (Production)
  working-directory: ./frontend
  env:
    VITE_API_BASE_URL: ${{ secrets.PROD_API_URL }}
    VITE_SENTRY_DSN: ${{ secrets.SENTRY_DSN }}
    VITE_SENTRY_ENVIRONMENT: production
  run: pnpm build
```

### 9. Add Documentation to README

Add to `execution-plans/planning-ui/README.md`:

```markdown
## Environment Setup

1. Copy the example environment file:
   ```bash
   cp frontend/.env.example frontend/.env.development
   ```

2. Edit `.env.development` and set required variables:
   - `VITE_API_BASE_URL` - Backend API URL (default: http://localhost:3005/api/v1)
   - `VITE_SENTRY_DSN` - Sentry error tracking (optional in development)

3. Start the development server:
   ```bash
   cd frontend && pnpm dev
   ```

### Environment Files

- `.env.example` - Template with all variables documented
- `.env.development` - Local development (gitignored)
- `.env.staging` - Staging environment (gitignored)
- `.env.production` - Production environment (gitignored)

**IMPORTANT:** Never commit `.env.*` files to git (except `.env.example`)
```

## Additional Notes

### Security Best Practices

- **Never commit secrets:** All `.env.*` files (except `.env.example`) are gitignored
- **Use GitHub Secrets for CI/CD:** Store sensitive values in repository secrets, not in workflow files
- **Rotate secrets regularly:** API tokens, Sentry DSNs should be rotated quarterly
- **Principle of least privilege:** Only expose variables needed by frontend (prefix with `VITE_`)

### Vite Environment Variable Behavior

- Only variables prefixed with `VITE_` are exposed to the client bundle
- Environment variables are replaced at **build time** (not runtime)
- Use `import.meta.env.VARIABLE_NAME` to access variables (not `process.env`)

### Production Deployment

For production, use a secrets manager instead of `.env` files:
- **Vercel:** Set environment variables in project settings (automatically injected at build time)
- **Netlify:** Set environment variables in site settings
- **Self-hosted:** Use Docker secrets or Kubernetes ConfigMaps/Secrets

## Test Cases

### Environment Validation - Success
1. Copy `.env.example` to `.env.development`
2. Set `VITE_API_BASE_URL=http://localhost:3005/api/v1`
3. Run `pnpm dev`
4. Verify console log: `[ENV] Environment configuration validated`

### Environment Validation - Missing Required Variable
1. Create empty `.env.development` file
2. Run `pnpm dev`
3. Verify error: `Missing required environment variables: VITE_API_BASE_URL`

### Environment Validation - Invalid URL
1. Set `VITE_API_BASE_URL=not-a-url`
2. Run `pnpm dev`
3. Verify error: `Invalid VITE_API_BASE_URL`

### Feature Flags
1. Set `VITE_FEATURE_KANBAN_BOARD=false` in `.env.development`
2. Run `pnpm dev`
3. Verify kanban board route is not rendered
4. Set `VITE_FEATURE_KANBAN_BOARD=true`
5. Rebuild and verify kanban board route is rendered

### API Client Uses Environment Variable
1. Set `VITE_API_BASE_URL=http://custom-api.local/api/v1`
2. Build the app: `pnpm build`
3. Inspect `dist/assets/*.js` and verify API client uses `http://custom-api.local/api/v1`

## How It Contributes to the Overall Execution Plan

This task establishes **configuration discipline** that prevents environment-specific bugs and enables:
- **Environment Parity:** Development, staging, and production behave consistently
- **Feature Flags:** Ability to enable/disable features per environment (critical for progressive rollout)
- **Security:** Secrets never committed to version control
- **Flexibility:** Easy to switch between backend environments (local, staging, production)

**Unblocks:**
- Task 0.1: CI/CD Pipeline (needs environment variables for deployments)
- Task 0.3: Observability (needs Sentry DSN environment variable)
- Task 1.2: API Client (needs VITE_API_BASE_URL)
- All subsequent phases (all rely on API client configuration)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Environment configuration is an outer-layer concern
- **Dependency Rule:** Core domain logic never imports from `config/env.ts`; only infrastructure and API layers access environment variables

### SOLID Principles
- **Single Responsibility Principle:** `env.ts` has one responsibility: validate and expose environment configuration
- **Open/Closed Principle:** New environment variables can be added without modifying existing validation logic

### Clean Code
- **Fail Fast:** Invalid configuration throws error on startup, not during runtime
- **Explicit Over Implicit:** Type-safe `env` object makes it clear what configuration is available
- **Self-Documenting:** `.env.example` serves as documentation for all required variables
