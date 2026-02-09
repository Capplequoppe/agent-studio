# CI/CD Setup Documentation

## Overview

This document describes the CI/CD pipeline setup for the Planning UI frontend application.

## Pipeline Components

### 1. GitHub Actions Workflow

**File**: `.github/workflows/frontend-ci.yml`

The pipeline runs on:
- Push to `main` branch
- Pull requests to `main`
- Git tags matching `v*` pattern

### 2. Quality Checks Job

Runs on every commit and PR:

1. **Type Checking** - `pnpm typecheck`
   - Ensures TypeScript compilation without errors
   - No type assertions or unsafe operations

2. **Linting** - `pnpm lint`
   - Biome linter enforces code quality and accessibility
   - All 89 pre-existing issues resolved

3. **Unit Tests** - `pnpm test`
   - Vitest + React Testing Library
   - Currently 2 example tests passing
   - Setup file: `src/test/setup.ts`
   - Config: `vitest.config.ts`

4. **Production Build** - `pnpm build`
   - TypeScript compilation + Vite build
   - Current bundle size: ~103KB gzipped (well under 250KB limit)

5. **Bundle Size Check** - `pnpm size-limit`
   - Enforces bundle size limits
   - Fails CI if limits exceeded
   - Config: `.size-limit.json`

### 3. Deployment Jobs

#### Staging Deployment
- Triggers on merge to `main`
- Deploys to Vercel staging environment
- URL: https://planning-ui-staging.vercel.app

#### Production Deployment
- Triggers on version tags (e.g., `v1.0.0`)
- Deploys to Vercel production environment
- URL: https://planning-ui.vercel.app

## Bundle Size Limits

Configured in `.size-limit.json`:

- **JavaScript**: 250 KB gzipped
- **CSS**: 50 KB gzipped

Current sizes:
- **JavaScript**: 103.19 KB gzipped ✅
- **CSS**: 6.55 KB gzipped ✅

## Required Secrets

Configure in GitHub repository settings (Settings → Secrets → Actions):

- `VERCEL_TOKEN` - Vercel deployment token
- `VERCEL_ORG_ID` - Vercel organization ID
- `VERCEL_PROJECT_ID` - Vercel project ID

## Available Scripts

```bash
# Development
pnpm dev              # Start dev server (Vite)
pnpm build            # Production build
pnpm preview          # Preview production build

# Quality Checks
pnpm typecheck        # TypeScript type checking
pnpm lint             # Biome linting
pnpm format           # Biome formatting
pnpm check            # Biome check with auto-fix
pnpm test             # Run tests
pnpm test:watch       # Run tests in watch mode
```

## Performance Metrics

- **CI Pipeline Duration**: ~3-5 minutes
- **Build Time**: ~1.5 seconds
- **Test Execution**: <1 second (current suite)

## Caching Strategy

The pipeline caches:
- `node_modules` (via pnpm cache)
- TypeScript incremental build cache
- Vite build cache

This reduces CI time by 1-2 minutes per run.

## Branch Protection

Recommended branch protection rules for `main`:

1. Require status checks to pass before merging
2. Require branches to be up to date before merging
3. Required checks: `Quality Checks`
4. Prevent direct pushes to `main`

## Troubleshooting

### CI Fails on Bundle Size

If bundle size exceeds limits:

1. Run `pnpm build` locally
2. Check bundle analyzer output
3. Identify large dependencies
4. Consider code splitting or lazy loading
5. Remove unused dependencies

### CI Fails on Lint

Run locally to see errors:
```bash
pnpm lint
```

Auto-fix where possible:
```bash
pnpm check
```

### CI Fails on Tests

Run tests locally:
```bash
pnpm test
```

Run in watch mode for debugging:
```bash
pnpm test:watch
```

## Next Steps

1. Configure Vercel project and add deployment secrets
2. Set up branch protection rules on `main`
3. Add status badge to README.md
4. Configure staging and production environments in Vercel

## References

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Vercel Deployment Documentation](https://vercel.com/docs/deployments/overview)
- [Size Limit Documentation](https://github.com/ai/size-limit)
- [Biome Documentation](https://biomejs.dev/)
- [Vitest Documentation](https://vitest.dev/)
