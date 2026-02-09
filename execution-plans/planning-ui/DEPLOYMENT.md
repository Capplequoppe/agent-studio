# Planning UI - Deployment Runbook

## Overview

This runbook provides step-by-step procedures for deploying the Planning UI application to staging and production environments. Follow these procedures carefully to ensure safe, reliable deployments.

**Deployment Platform:** Vercel
**CI/CD:** GitHub Actions
**Environments:** Staging, Production

## Pre-Deployment Checklist

Before any deployment:

- [ ] All tests passing locally (`pnpm test`)
- [ ] Type checking passes (`pnpm typecheck`)
- [ ] Linting passes (`pnpm lint`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Bundle size under budget (`pnpm size-limit`)
- [ ] Changes reviewed and approved
- [ ] Changelog updated (for production)

## Staging Deployment

### Trigger

**Automatic:** Merge to `main` branch

```bash
# 1. Merge PR to main
git checkout main
git pull origin main

# 2. Push to trigger deployment
git push origin main
```

### Automated Steps

GitHub Actions automatically:

1. Runs quality checks (lint, typecheck, tests)
2. Runs security scan (`pnpm audit`)
3. Deploys to Vercel staging
4. Runs smoke tests
5. Comments deployment URL on PR (if applicable)

### Manual Verification

After automated deployment completes:

1. **Visit staging URL:** https://planning-ui-staging.vercel.app
2. **Login** with test account
3. **Test core workflows:**
   - Create a test plan
   - Add an epic
   - Add a work item
   - Change work item status
   - Verify plan appears in list
4. **Check Sentry** for new errors: https://sentry.io
5. **Review Web Vitals** in Vercel dashboard

### Rollback (Staging)

Vercel keeps last 10 deployments:

**Via Vercel Dashboard:**
1. Go to Vercel dashboard → Deployments
2. Find previous successful deployment
3. Click "Promote to Production" (promotes to staging domain)

**Via Vercel CLI:**
```bash
cd frontend
vercel rollback https://planning-ui-staging.vercel.app
```

## Production Deployment

### Trigger

**Manual:** Create and push a release tag

```bash
# 1. Ensure main is up to date
git checkout main
git pull origin main

# 2. Create release tag (semantic versioning)
git tag v1.0.0

# 3. Push tag to trigger production deployment
git push origin v1.0.0
```

### Pre-Deployment Checklist

Before creating release tag:

- [ ] All tests passing in staging
- [ ] No critical errors in Sentry (staging)
- [ ] Lighthouse performance score ≥90
- [ ] Security scan passed (no high/critical vulnerabilities)
- [ ] Bundle size under 250KB gzipped
- [ ] Changelog updated with release notes
- [ ] Team notified of deployment window
- [ ] Deployment scheduled during low-traffic hours (if applicable)

### Automated Steps

GitHub Actions automatically:

1. Runs quality checks (lint, typecheck, tests, coverage)
2. Runs security scan
3. Runs performance test (Lighthouse CI)
4. Deploys to Vercel production
5. Runs smoke tests
6. Runs health check
7. Checks security headers
8. Creates deployment summary

### Post-Deployment Verification (Critical)

**Within 10 minutes of deployment:**

1. **Visit production URL:** https://planning-ui.vercel.app
2. **Run smoke tests manually:**
   ```bash
   curl -f https://planning-ui.vercel.app
   curl -f https://planning-ui.vercel.app/plans
   ```
3. **Login** with real account
4. **Test critical workflows:**
   - Create plan
   - Add epic
   - Add work item
   - Change work item status
   - Delete work item
5. **Check Sentry** for error spike: https://sentry.io
6. **Monitor Web Vitals** in Vercel dashboard for 30 minutes
7. **Check API backend logs** for increased error rate

### Post-Deployment Monitoring

**First 24 Hours:**

Monitor these metrics:

1. **Error Rate** (Sentry)
   - Target: <1%
   - Alert: >5%

2. **Web Vitals** (Vercel Analytics)
   - LCP (Largest Contentful Paint): <2.5s
   - FID (First Input Delay): <100ms
   - CLS (Cumulative Layout Shift): <0.1

3. **Page Load Time**
   - Target: <2 seconds
   - Alert: >5 seconds

4. **API Response Time**
   - Target: <500ms
   - Alert: >2 seconds

### Rollback Procedure (Production)

**When to Rollback:**

Rollback immediately if:
- Deployment fails smoke tests
- Error rate >5% in first 10 minutes
- Critical functionality broken (login, plan creation)
- Performance regression >50% (LCP >4 seconds)

**Do NOT rollback for:**
- Minor UI bugs (fix in next release)
- Non-critical features broken (disable via feature flag)
- Single-user issues (investigate first)

**Rollback Steps (< 5 minutes):**

**Option 1: Via Vercel CLI (Fastest)**
```bash
cd frontend
vercel rollback https://planning-ui.vercel.app
```

**Option 2: Via Vercel Dashboard**
1. Go to Vercel dashboard → Deployments
2. Find previous successful deployment
3. Click "Promote to Production"

**Verify Rollback:**
```bash
# Check version is rolled back
curl -s https://planning-ui.vercel.app | grep -o 'version: [^"]*'

# Run smoke tests
curl -f https://planning-ui.vercel.app
curl -f https://planning-ui.vercel.app/plans
```

**After Rollback:**
1. Create incident in incident.io or Jira
2. Notify team in #incidents Slack channel
3. Investigate root cause
4. Create hotfix branch from previous tag
5. Fix issue
6. Deploy hotfix to staging
7. Verify fix in staging
8. Deploy hotfix to production

## Smoke Tests

### Automated Smoke Tests (CI/CD)

These run automatically after every deployment:

1. **Homepage loads (200 OK)**
   ```bash
   curl -f https://planning-ui.vercel.app
   ```

2. **Plans page loads (200 OK)**
   ```bash
   curl -f https://planning-ui.vercel.app/plans
   ```

3. **JavaScript bundle present**
   ```bash
   curl -s https://planning-ui.vercel.app | grep -q "script"
   ```

4. **Security headers present**
   ```bash
   curl -I https://planning-ui.vercel.app | grep "X-Frame-Options"
   ```

### Manual Smoke Tests

After production deployment, manually verify:

1. **Authentication**
   - Login with test account
   - Verify redirect to /plans
   - Verify user name displayed in header
   - Logout
   - Verify redirect to /login

2. **Plan Management**
   - Create new plan
   - Verify plan appears in list
   - Edit plan title
   - Delete plan
   - Verify plan removed from list

3. **Epic Management**
   - Open plan detail
   - Create new epic
   - Verify epic appears in plan
   - Edit epic title
   - Delete epic

4. **Work Item Management**
   - Create new work item
   - Change status (ready → in_progress)
   - Verify status badge updates
   - Add acceptance criteria
   - Delete work item

## Health Checks

### Automated Health Checks (CI/CD)

Run after production deployment:

1. **Response Time Check**
   ```bash
   # Fail if response time > 5 seconds
   curl -o /dev/null -s -w '%{time_total}' https://planning-ui.vercel.app
   ```

2. **SSL Certificate Check**
   ```bash
   # Verify valid SSL certificate
   curl -vI https://planning-ui.vercel.app 2>&1 | grep "SSL certificate verify ok"
   ```

### Manual Health Checks

1. **Web Vitals (Vercel Dashboard)**
   - Navigate to Vercel project → Analytics
   - Check LCP, FID, CLS metrics
   - Verify no performance regressions

2. **Error Rate (Sentry Dashboard)**
   - Navigate to Sentry project → Issues
   - Check error rate over last hour
   - Verify no new error types

3. **API Connectivity**
   - Login to app
   - Verify API requests succeed (check Network tab)
   - Check for CORS errors in console

## Monitoring

### Real-Time Monitoring

**Sentry (Error Tracking)**
- Dashboard: https://sentry.io/organizations/your-org/projects/planning-ui/
- Alerts: Email + Slack #alerts channel
- Thresholds:
  - Error rate >1%: Warning
  - Error rate >5%: Critical

**Vercel Analytics (Web Vitals)**
- Dashboard: Vercel project → Analytics
- Metrics: LCP, FID, CLS, TTFB
- Thresholds:
  - LCP >2.5s: Warning
  - LCP >4s: Critical

**API Backend Logs**
- Monitor API error rate
- Check for increased 5xx errors
- Review slow query logs

### Post-Deployment Monitoring Schedule

**First 10 minutes:** Active monitoring (watch dashboards)
**First hour:** Check every 15 minutes
**First 24 hours:** Check every 4 hours
**After 24 hours:** Return to normal monitoring

## Deployment Schedule

### Regular Releases

- **Staging:** Continuous (every merge to main)
- **Production:** Weekly releases (Fridays 2pm PST)
- **Hotfixes:** As needed (any time)

### Deployment Windows

**Recommended:**
- Friday afternoons (2pm-4pm PST)
- Low traffic period
- Team available to monitor

**Avoid:**
- Peak hours (9am-5pm PST)
- End of sprint
- Before holidays/weekends (unless hotfix)

## Hotfix Deployment

### When to Deploy Hotfix

Hotfix required for:
- **P0 (Critical):** App completely down
- **P1 (High):** Core functionality broken
- Security vulnerability discovered

### Hotfix Process

1. **Create hotfix branch from production tag:**
   ```bash
   git checkout v1.0.0
   git checkout -b hotfix/fix-critical-bug
   ```

2. **Fix issue:**
   ```bash
   # Make minimal changes to fix issue
   git add .
   git commit -m "hotfix: fix critical bug in authentication"
   ```

3. **Deploy to staging first:**
   ```bash
   git checkout main
   git merge hotfix/fix-critical-bug
   git push origin main
   ```

4. **Verify fix in staging**

5. **Create hotfix tag:**
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

6. **Monitor production for 1 hour after deployment**

7. **Merge hotfix back to main:**
   ```bash
   git checkout main
   git merge hotfix/fix-critical-bug
   git push origin main
   ```

## Incident Response

See [INCIDENT-RESPONSE.md](./INCIDENT-RESPONSE.md) for detailed incident response procedures.

**Quick Reference:**

**P0 (Critical):** App down → Rollback immediately → Page on-call engineer
**P1 (High):** Core feature broken → Disable feature flag → Fix within 4 hours
**P2 (Medium):** Non-critical feature broken → Document workaround → Fix in next release
**P3 (Low):** Minor issue → Fix in next release

## Troubleshooting

### Deployment Fails with "Build Error"

**Cause:** TypeScript errors or build failures

**Solution:**
1. Check GitHub Actions logs for error details
2. Run `pnpm typecheck` and `pnpm build` locally
3. Fix errors
4. Push fix and retry deployment

### Deployment Succeeds but App Shows White Screen

**Cause:** Runtime JavaScript error

**Solution:**
1. Check Sentry for JavaScript errors
2. Check browser console for errors
3. Verify environment variables set correctly in Vercel
4. Rollback if critical

### Smoke Tests Fail with "Connection Refused"

**Cause:** Deployment not fully propagated to CDN

**Solution:**
1. Wait 30 seconds and retry
2. Check Vercel dashboard for deployment status
3. If still failing after 2 minutes, rollback

### API Requests Fail with CORS Error

**Cause:** API base URL misconfigured

**Solution:**
1. Check `VITE_API_BASE_URL` environment variable in Vercel
2. Verify API backend allows requests from frontend domain
3. Update environment variable if incorrect
4. Redeploy

## Secrets Management

### Required Secrets (GitHub Actions)

Configure in GitHub repository → Settings → Secrets:

- `VERCEL_TOKEN`: Vercel authentication token
- `VERCEL_ORG_ID`: Vercel organization ID
- `VERCEL_PROJECT_ID`: Vercel project ID
- `STAGING_API_URL`: Staging API base URL
- `PROD_API_URL`: Production API base URL
- `SENTRY_DSN`: Sentry project DSN
- `CODECOV_TOKEN`: Codecov upload token (optional)

### Required Environment Variables (Vercel)

Configure in Vercel project → Settings → Environment Variables:

**Staging:**
- `VITE_API_BASE_URL`: https://api-staging.example.com/api/v1
- `VITE_SENTRY_DSN`: (Sentry DSN)
- `VITE_SENTRY_ENVIRONMENT`: staging
- `VITE_FEATURE_KANBAN_BOARD`: true
- `VITE_FEATURE_DEPENDENCY_GRAPH`: true
- `VITE_FEATURE_SYNC`: true
- `VITE_DEBUG_MODE`: false

**Production:**
- `VITE_API_BASE_URL`: https://api.example.com/api/v1
- `VITE_SENTRY_DSN`: (Sentry DSN)
- `VITE_SENTRY_ENVIRONMENT`: production
- `VITE_FEATURE_KANBAN_BOARD`: true
- `VITE_FEATURE_DEPENDENCY_GRAPH`: false (disabled in production initially)
- `VITE_FEATURE_SYNC`: true
- `VITE_DEBUG_MODE`: false

## Feature Flags

Feature flags allow enabling/disabling features without code changes:

**VITE_FEATURE_KANBAN_BOARD:**
- Default: `true` (staging), `true` (production)
- Purpose: Enable kanban board view

**VITE_FEATURE_DEPENDENCY_GRAPH:**
- Default: `true` (staging), `false` (production)
- Purpose: Enable dependency graph visualization
- Note: Disabled in production initially for performance testing

**VITE_FEATURE_SYNC:**
- Default: `true` (staging), `true` (production)
- Purpose: Enable GitLab/GitHub sync

## Contact Information

**On-Call Engineer:** See PagerDuty schedule
**Incident Channel:** #incidents (Slack)
**Deployment Notifications:** #deployments (Slack)
**Engineering Channel:** #engineering (Slack)

## Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Sentry Documentation](https://docs.sentry.io)
- [Incident Response Playbook](./INCIDENT-RESPONSE.md)
