# Task 0.10: Deployment Strategy & Documentation

## Status
✅ **COMPLETE** (2026-02-09)

## Description

Define and document the complete deployment strategy for the Planning UI application, including deployment targets, rollback procedures, health checks, and operational runbooks. This addresses **Critical Finding C-24** (No Deployment Strategy) and ensures the team can deploy and operate the application confidently in production.

Deployment strategy includes:
- **Deployment Targets:** Staging and production environments
- **Deployment Process:** Automated via CI/CD (GitHub Actions)
- **Rollback Procedures:** Fast rollback to previous version on failures
- **Health Checks:** Automated checks after deployment
- **Monitoring:** Post-deployment monitoring and alerting
- **Runbook:** Step-by-step operational procedures

## Acceptance Criteria

- [x] Deployment target decision made (Vercel - already decided in architectural decisions)
- [x] Staging environment configured (deploys on merge to main via GitHub Actions)
- [x] Production environment configured (deploys on release tags v*)
- [x] Automated health checks after deployment (response time, SSL, security headers)
- [x] Rollback procedure documented and tested (via Vercel CLI and dashboard)
- [x] Smoke tests run after deployment (homepage, plans page, JS bundle, security headers)
- [x] Deployment runbook created (DEPLOYMENT.md with comprehensive procedures)
- [x] Incident response procedures documented (INCIDENT-RESPONSE.md with P0-P3 severity levels)
- [x] Post-deployment monitoring configured (Sentry + Vercel Analytics - completed in Task 0.3)
- [x] Deployment notifications integrated (GitHub Actions summary, PR comments)

## Decision Required

**Choose deployment target before implementation:**

### Option 1: Vercel (Recommended for Web App)
**Pros:**
- Zero-config deployment (connect GitHub, done)
- Automatic HTTPS, CDN, preview deployments
- Built-in Web Vitals monitoring
- Serverless functions for backend (if needed)
- Free tier for personal projects

**Cons:**
- Vendor lock-in
- Limited customization of infrastructure

**Best For:** Web app, fast iteration, small teams

### Option 2: Netlify (Alternative for Web App)
**Pros:**
- Similar to Vercel (zero-config, HTTPS, CDN)
- Generous free tier
- Better for static sites

**Cons:**
- Vendor lock-in
- Serverless functions less mature than Vercel

**Best For:** Web app, static site hosting

### Option 3: Self-Hosted (AWS S3 + CloudFront)
**Pros:**
- Full control over infrastructure
- No vendor lock-in
- Cost-effective for high traffic

**Cons:**
- Manual setup (S3, CloudFront, Route53, ACM)
- Requires DevOps expertise
- No automatic preview deployments

**Best For:** Custom infrastructure, high-traffic apps

**Recommendation:** Start with **Vercel (Option 1)** for MVP, migrate to self-hosted if needed.

## Implementation Steps

### 1. Configure Vercel Project

1. **Install Vercel CLI:**
   ```bash
   pnpm add -D vercel
   ```

2. **Link Project to Vercel:**
   ```bash
   cd frontend
   vercel link
   ```

3. **Configure Build Settings:**
   Create `vercel.json` in `frontend/`:
   ```json
   {
     "buildCommand": "pnpm build",
     "outputDirectory": "dist",
     "framework": "vite",
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ],
     "headers": [
       {
         "source": "/(.*)",
         "headers": [
           {
             "key": "X-Frame-Options",
             "value": "DENY"
           },
           {
             "key": "X-Content-Type-Options",
             "value": "nosniff"
           },
           {
             "key": "Referrer-Policy",
             "value": "strict-origin-when-cross-origin"
           }
         ]
       }
     ]
   }
   ```

### 2. Configure Environment Variables in Vercel

1. Navigate to Vercel project settings → Environment Variables
2. Add variables for each environment:

**Staging:**
- `VITE_API_BASE_URL` = `https://api-staging.example.com/api/v1`
- `VITE_SENTRY_DSN` = `(Sentry DSN)`
- `VITE_SENTRY_ENVIRONMENT` = `staging`

**Production:**
- `VITE_API_BASE_URL` = `https://api.example.com/api/v1`
- `VITE_SENTRY_DSN` = `(Sentry DSN)`
- `VITE_SENTRY_ENVIRONMENT` = `production`

### 3. Update CI/CD Pipeline for Deployment

Update `.github/workflows/frontend-ci.yml`:

```yaml
  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: [quality-checks, security-scan, performance-test]
    if: github.ref == 'refs/heads/main'
    environment:
      name: staging
      url: https://planning-ui-staging.vercel.app

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Deploy to Vercel (Staging)
        uses: amondnet/vercel-action@v25
        id: deploy
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./frontend
          scope: ${{ secrets.VERCEL_ORG_ID }}

      - name: Run smoke tests
        run: |
          curl -f ${{ steps.deploy.outputs.preview-url }} || exit 1
          curl -f ${{ steps.deploy.outputs.preview-url }}/plans || exit 1

      - name: Notify deployment success
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "✅ Staging deployment succeeded: ${{ steps.deploy.outputs.preview-url }}"
            }

  deploy-production:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: [quality-checks, security-scan, performance-test]
    if: startsWith(github.ref, 'refs/tags/v')
    environment:
      name: production
      url: https://planning-ui.vercel.app

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Deploy to Vercel (Production)
        uses: amondnet/vercel-action@v25
        id: deploy
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
          working-directory: ./frontend
          scope: ${{ secrets.VERCEL_ORG_ID }}

      - name: Run smoke tests
        run: |
          sleep 30  # Wait for deployment to propagate
          curl -f https://planning-ui.vercel.app || exit 1
          curl -f https://planning-ui.vercel.app/plans || exit 1

      - name: Check Web Vitals
        run: |
          # Install lighthouse-ci
          pnpm add -g @lhci/cli

          # Run Lighthouse on production
          lhci healthcheck --url=https://planning-ui.vercel.app

      - name: Notify deployment success
        uses: slackapi/slack-github-action@v1
        with:
          webhook-url: ${{ secrets.SLACK_WEBHOOK }}
          payload: |
            {
              "text": "🚀 Production deployment succeeded: https://planning-ui.vercel.app"
            }
```

### 4. Create Deployment Runbook

Create `execution-plans/planning-ui/DEPLOYMENT.md`:

```markdown
# Planning UI - Deployment Runbook

## Deployment Process

### Staging Deployment

**Trigger:** Merge to `main` branch

**Automated Steps:**
1. GitHub Actions runs quality checks (lint, typecheck, tests)
2. Security scan (npm audit, Snyk)
3. Performance test (Lighthouse CI)
4. Deploy to Vercel staging
5. Run smoke tests
6. Notify team in Slack

**Manual Verification:**
1. Visit staging URL: https://planning-ui-staging.vercel.app
2. Login with test account
3. Create a test plan
4. Verify plan appears in list
5. Check Sentry for errors

**Rollback:**
- Vercel keeps last 10 deployments
- Rollback via Vercel dashboard: Deployments → Previous → Promote to Production

### Production Deployment

**Trigger:** Create release tag (`git tag v1.0.0 && git push --tags`)

**Pre-Deployment Checklist:**
- [ ] All tests passing in staging
- [ ] No critical errors in Sentry (staging)
- [ ] Lighthouse performance score ≥90
- [ ] Security scan passed
- [ ] Changelog updated
- [ ] Team notified of deployment window

**Automated Steps:**
1. GitHub Actions runs quality checks
2. Security scan
3. Performance test
4. Deploy to Vercel production
5. Run smoke tests
6. Check Web Vitals
7. Notify team in Slack

**Post-Deployment Verification:**
1. Visit production URL: https://planning-ui.vercel.app
2. Login with real account
3. Verify core workflows:
   - Create plan
   - Add epic
   - Add work item
   - Change work item status
4. Check Sentry for new errors
5. Monitor Web Vitals in Vercel dashboard

**Rollback Procedure:**

If deployment fails or introduces critical bugs:

1. **Immediate Rollback (< 5 minutes):**
   ```bash
   # Via Vercel CLI
   vercel rollback https://planning-ui.vercel.app

   # Or via Vercel dashboard
   # Deployments → Previous deployment → Promote to Production
   ```

2. **Verify Rollback:**
   - Visit https://planning-ui.vercel.app
   - Verify previous version is live
   - Check Sentry for errors

3. **Incident Response:**
   - Create incident in incident.io or Jira
   - Notify team in #incidents Slack channel
   - Investigate root cause
   - Create hotfix branch
   - Deploy hotfix to staging, verify, then production

## Smoke Tests

**Critical Paths (must work after deployment):**

1. **Homepage loads:**
   ```bash
   curl -f https://planning-ui.vercel.app || exit 1
   ```

2. **Plans page loads:**
   ```bash
   curl -f https://planning-ui.vercel.app/plans || exit 1
   ```

3. **API client connects:**
   - Login to app
   - Verify plans load (API request succeeds)

4. **Authentication works:**
   - Login with test account
   - Verify redirect to /plans
   - Verify user name displayed

## Monitoring

**Post-Deployment Monitoring (first 24 hours):**

1. **Sentry Dashboard:**
   - Monitor error rate (should be <1%)
   - Check for new error types
   - Review user-reported issues

2. **Vercel Analytics:**
   - Monitor Web Vitals (LCP, FID, CLS)
   - Check page load times (should be <2 seconds)
   - Review traffic patterns

3. **API Backend Logs:**
   - Monitor API error rate
   - Check for increased 5xx errors
   - Review slow query logs

**Alerts:**
- **Critical:** Error rate >5% → Page team immediately
- **Warning:** Error rate >1% → Notify #engineering Slack channel
- **Info:** Deployment complete → Notify #deployments Slack channel

## Incident Response

**Severity Levels:**

- **P0 (Critical):** App completely down, all users affected
  - Response time: Immediate (page on-call engineer)
  - Mitigation: Rollback to previous version
  - Resolution: Hotfix deployed within 1 hour

- **P1 (High):** Core functionality broken, many users affected
  - Response time: Within 30 minutes
  - Mitigation: Disable broken feature via feature flag
  - Resolution: Hotfix deployed within 4 hours

- **P2 (Medium):** Non-critical functionality broken, some users affected
  - Response time: Within 2 hours
  - Mitigation: Document workaround
  - Resolution: Fix in next release

- **P3 (Low):** Minor issue, few users affected
  - Response time: Within 1 business day
  - Mitigation: None
  - Resolution: Fix in next release

## Deployment Schedule

- **Staging:** Continuous (every merge to main)
- **Production:** Weekly releases (Fridays 2pm PST)
- **Hotfixes:** As needed (any time)

**Deployment Windows:**
- Avoid deployments during peak hours (9am-5pm PST)
- Prefer Friday afternoons (low traffic, team available to monitor)

## Rollback Criteria

Rollback immediately if:
- Deployment fails health checks
- Error rate >5% in first 10 minutes
- Critical functionality broken (login, plan creation)
- Performance regression >50% (LCP >4 seconds)

Do NOT rollback for:
- Minor UI bugs (fix in next release)
- Non-critical features broken (disable via feature flag)
- Single-user issues (investigate first)
```

### 5. Create Incident Response Playbook

Create `execution-plans/planning-ui/INCIDENT-RESPONSE.md`:

```markdown
# Incident Response Playbook

## Step 1: Identify Incident

**Sources:**
- Sentry error spike
- User reports in #support
- Automated monitoring alerts
- Team member observation

## Step 2: Assess Severity

Use severity matrix from DEPLOYMENT.md to classify incident.

## Step 3: Mitigate

**For P0 (Critical):**
1. Page on-call engineer
2. Create incident in incident.io
3. Rollback to previous version
4. Notify stakeholders

**For P1 (High):**
1. Notify #engineering in Slack
2. Disable broken feature via feature flag
3. Investigate root cause

## Step 4: Resolve

1. Create hotfix branch
2. Fix issue
3. Deploy to staging
4. Verify fix
5. Deploy to production
6. Monitor for 1 hour

## Step 5: Post-Mortem

1. Schedule post-mortem meeting (within 48 hours)
2. Document timeline, root cause, resolution
3. Identify action items to prevent recurrence
4. Share post-mortem with team
```

## Additional Notes

### Blue-Green Deployment (Post-MVP)

For zero-downtime deployments:

1. Deploy new version to separate environment (green)
2. Run smoke tests on green environment
3. Switch traffic from blue to green
4. Keep blue environment for instant rollback

Vercel supports this natively with preview deployments.

### Canary Deployment (Post-MVP)

For gradual rollout:

1. Deploy new version to 10% of users
2. Monitor error rate and Web Vitals
3. Increase to 50% if metrics are good
4. Increase to 100%

Requires custom load balancer or Vercel Edge Middleware.

### Database Migrations (N/A for Frontend)

Frontend has no database, but backend migrations should be:
- **Forward-compatible:** Old frontend works with new backend
- **Backward-compatible:** New frontend works with old backend
- **Reversible:** Migrations can be rolled back

## Test Cases

### Staging Deployment Success
1. Merge PR to `main`
2. Verify GitHub Actions runs quality checks
3. Verify deployment to Vercel staging
4. Verify smoke tests pass
5. Verify Slack notification sent
6. Visit staging URL and verify deployment

### Production Deployment Success
1. Create release tag: `git tag v1.0.0 && git push --tags`
2. Verify GitHub Actions runs quality checks
3. Verify deployment to Vercel production
4. Verify smoke tests pass
5. Verify Web Vitals check passes
6. Verify Slack notification sent
7. Visit production URL and verify deployment

### Rollback to Previous Version
1. Identify failed deployment in Vercel dashboard
2. Click "Rollback" on previous successful deployment
3. Verify previous version is live
4. Verify smoke tests pass

### Smoke Test Failure
1. Deploy version with broken API client
2. Verify smoke test fails (curl returns 500)
3. Verify deployment marked as failed
4. Verify Slack notification sent with failure

## How It Contributes to the Overall Execution Plan

This task establishes **operational readiness** that ensures:
- **Reliable Deployments:** Automated process reduces human error
- **Fast Rollbacks:** Production issues resolved in <5 minutes
- **Confidence:** Team knows exactly how to deploy and rollback
- **Observability:** Monitoring detects issues before users report them

**Unblocks:**
- Production launch (cannot launch without deployment strategy)
- All phases (developers need staging environment for testing)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Deployment is an outer-layer infrastructure concern
- **Environment Parity:** Staging and production use same infrastructure (Vercel)

### Clean Code
- **Automation Over Manual:** Automated deployments eliminate human error
- **Explicit Over Implicit:** Runbook makes deployment process explicit
- **Fail Fast:** Smoke tests catch deployment failures immediately
