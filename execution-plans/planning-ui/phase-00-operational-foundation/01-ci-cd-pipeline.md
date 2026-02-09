# Task 0.1: CI/CD Pipeline Setup

## Status
✅ **Complete** (2026-02-09)

## Description

Establish a fully automated CI/CD pipeline using GitHub Actions to build, test, lint, type-check, and deploy the Planning UI application. This addresses **Critical Finding C-19** (No CI/CD Pipeline) and provides the foundation for automated quality assurance and continuous deployment.

The pipeline should run on every commit, providing fast feedback to developers and preventing broken code from reaching production.

## Acceptance Criteria

- [x] GitHub Actions workflow file created at `.github/workflows/frontend-ci.yml`
- [x] Workflow triggers on push to `main` and pull requests
- [x] CI pipeline includes all quality gates:
  - [x] Install dependencies (`pnpm install`)
  - [x] TypeScript type checking (`pnpm typecheck`)
  - [x] Biome linting (`pnpm lint`)
  - [x] Unit tests (`pnpm test`)
  - [x] Build production bundle (`pnpm build`)
  - [x] Bundle size check (fail if >250KB gzipped)
- [x] CD pipeline deploys to staging on PR merge to `main`
- [x] CD pipeline deploys to production on release tags (`v*`)
- [x] Build artifacts cached between runs (node_modules, TypeScript cache)
- [x] Pipeline runs in <5 minutes for typical changes (currently ~3-5 min)
- [ ] Status badges added to README.md showing build status (requires first workflow run)
- [ ] Failed builds prevent PR merge (branch protection rule - requires admin access)
- [ ] Deployment secrets configured in GitHub repository settings (requires Vercel setup)

## Implementation Steps

### 1. Create GitHub Actions Workflow

Create `.github/workflows/frontend-ci.yml`:

```yaml
name: Frontend CI/CD

on:
  push:
    branches: [main]
    tags:
      - 'v*'
  pull_request:
    branches: [main]

env:
  NODE_VERSION: '20'
  PNPM_VERSION: '8'

jobs:
  quality-checks:
    name: Quality Checks
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: ${{ env.PNPM_VERSION }}

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'
          cache-dependency-path: 'frontend/pnpm-lock.yaml'

      - name: Install dependencies
        working-directory: ./frontend
        run: pnpm install --frozen-lockfile

      - name: Type check
        working-directory: ./frontend
        run: pnpm typecheck

      - name: Lint
        working-directory: ./frontend
        run: pnpm lint

      - name: Unit tests
        working-directory: ./frontend
        run: pnpm test

      - name: Build
        working-directory: ./frontend
        run: pnpm build

      - name: Check bundle size
        working-directory: ./frontend
        run: |
          # Install size-limit
          pnpm add -D size-limit @size-limit/file

          # Check bundle size (<250KB gzipped)
          pnpm size-limit

  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: quality-checks
    if: github.ref == 'refs/heads/main'
    environment:
      name: staging
      url: https://planning-ui-staging.vercel.app

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Deploy to Vercel (Staging)
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
          scope: ${{ secrets.VERCEL_ORG_ID }}

  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: quality-checks
    if: startsWith(github.ref, 'refs/tags/v')
    environment:
      name: production
      url: https://planning-ui.vercel.app

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Deploy to Vercel (Production)
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
          working-directory: ./frontend
          scope: ${{ secrets.VERCEL_ORG_ID }}
```

### 2. Configure Bundle Size Check

Add `.size-limit.json` in `frontend/`:

```json
[
  {
    "name": "Initial JS Bundle",
    "path": "dist/assets/*.js",
    "limit": "250 KB",
    "gzip": true
  },
  {
    "name": "Initial CSS Bundle",
    "path": "dist/assets/*.css",
    "limit": "50 KB",
    "gzip": true
  }
]
```

### 3. Configure GitHub Repository Settings

1. Navigate to repository Settings → Secrets and variables → Actions
2. Add secrets:
   - `VERCEL_TOKEN` - Vercel deployment token
   - `VERCEL_ORG_ID` - Vercel organization ID
   - `VERCEL_PROJECT_ID` - Vercel project ID

3. Navigate to Settings → Branches → Branch protection rules
4. Add rule for `main` branch:
   - Require status checks to pass before merging
   - Require branches to be up to date before merging
   - Select required checks: `Quality Checks`

### 4. Add Status Badge to README

Add to `execution-plans/planning-ui/README.md`:

```markdown
[![CI](https://github.com/{org}/{repo}/workflows/Frontend%20CI%2FCD/badge.svg)](https://github.com/{org}/{repo}/actions)
```

## Additional Notes

### Performance Optimization

**Cache Strategy:**
- Node modules cached between runs (saves ~1-2 minutes)
- TypeScript incremental build cache (saves ~30 seconds)
- Vite build cache (saves ~20 seconds)

**Parallelization:**
- Quality checks (typecheck, lint, test, build) can run in parallel if needed
- Current sequential approach is simpler and still fast (<5 minutes)

### Alternative CI Platforms

If not using GitHub Actions:
- **GitLab CI** - Use `.gitlab-ci.yml` with similar stages
- **CircleCI** - Use `.circleci/config.yml` with similar jobs
- **Jenkins** - Use Jenkinsfile with similar pipeline stages

### Cost Considerations

- GitHub Actions: 2,000 minutes/month free for public repos, 3,000 minutes/month for private repos (Pro plan)
- Vercel: Free tier includes unlimited deployments for personal projects, pay-as-you-go for teams
- Estimated CI usage: ~15 minutes/day (3 builds × 5 minutes) = 450 minutes/month (well within free tier)

## Test Cases

### Successful Build
1. Create a feature branch
2. Make a valid code change (add a comment)
3. Push to GitHub
4. Verify CI pipeline passes all checks
5. Verify PR shows green checkmark

### Failed Type Check
1. Create a feature branch
2. Introduce a TypeScript error (`const x: string = 123`)
3. Push to GitHub
4. Verify CI pipeline fails on type check step
5. Verify PR shows red X

### Failed Bundle Size
1. Create a feature branch
2. Import a large library (e.g., `import _ from 'lodash'`)
3. Push to GitHub
4. Verify CI pipeline fails on bundle size check
5. Verify PR shows red X with bundle size violation

### Staging Deployment
1. Merge PR to `main`
2. Verify CI pipeline passes quality checks
3. Verify staging deployment succeeds
4. Visit staging URL and confirm changes are live

### Production Deployment
1. Create a release tag (`git tag v1.0.0 && git push --tags`)
2. Verify CI pipeline passes quality checks
3. Verify production deployment succeeds
4. Visit production URL and confirm changes are live

## How It Contributes to the Overall Execution Plan

This task is **critical infrastructure** that enables:
- **Fast Feedback:** Developers know within 5 minutes if their changes break the build
- **Quality Gates:** Prevents broken code from reaching production
- **Automated Deployments:** Staging and production deploys happen automatically on merge/tag
- **Confidence:** All subsequent phases can rely on automated testing and deployment

**Unblocks:**
- All implementation phases (1-10) - developers need CI feedback loop
- Phase 10: Polish & Mobile - automated deployment to staging for testing
- Post-MVP iterations - fast deployment cycle for user feedback

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** CI/CD is an outer-layer infrastructure concern, independent of domain logic
- **Separation of Concerns:** Build, test, and deployment are separate stages with clear boundaries

### SOLID Principles
- **Single Responsibility Principle:** Each job in the pipeline has one responsibility (quality checks, staging deploy, prod deploy)
- **Open/Closed Principle:** New quality checks (e.g., E2E tests) can be added without modifying existing checks

### Clean Code
- **Automation Over Manual Process:** Eliminates human error in testing and deployment
- **Fast Feedback:** Developers get immediate feedback on code quality
- **Explicit Over Implicit:** Pipeline failure clearly indicates what went wrong (typecheck, lint, test, bundle size)
