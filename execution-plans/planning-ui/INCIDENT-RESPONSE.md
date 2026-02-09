# Incident Response Playbook

## Overview

This playbook provides step-by-step procedures for responding to production incidents in the Planning UI application. Follow these procedures to minimize user impact and restore service quickly.

## Severity Levels

### P0 - Critical (Immediate Response)

**Definition:** Application completely down or unusable for all users

**Examples:**
- Homepage returning 500 errors
- Authentication completely broken
- Complete data loss
- Security breach

**Response Time:** Immediate (page on-call engineer)
**Mitigation:** Rollback to previous version within 5 minutes
**Resolution:** Hotfix deployed within 1 hour
**Stakeholder Notification:** CEO, CTO, Product Lead (immediate)

### P1 - High (Urgent Response)

**Definition:** Core functionality broken, many users affected

**Examples:**
- Plan creation failing
- Work item status updates not saving
- Sync with GitLab/GitHub failing
- Performance degradation >50%

**Response Time:** Within 30 minutes
**Mitigation:** Disable broken feature via feature flag, or rollback
**Resolution:** Hotfix deployed within 4 hours
**Stakeholder Notification:** Product Lead, Engineering Manager

### P2 - Medium (Standard Response)

**Definition:** Non-critical functionality broken, some users affected

**Examples:**
- Kanban board drag-and-drop not working
- Dependency graph visualization broken
- Export to markdown failing
- Minor UI rendering issues

**Response Time:** Within 2 hours
**Mitigation:** Document workaround, disable feature if needed
**Resolution:** Fix in next scheduled release
**Stakeholder Notification:** Engineering Manager

### P3 - Low (Routine Response)

**Definition:** Minor issue, few users affected, workaround available

**Examples:**
- Tooltip not displaying
- Minor styling inconsistency
- Non-critical validation message
- Documentation error

**Response Time:** Within 1 business day
**Mitigation:** None required
**Resolution:** Fix in next sprint
**Stakeholder Notification:** Product team via Jira

## Incident Response Process

### Step 1: Identify & Declare Incident

**Detection Sources:**

1. **Automated Alerts:**
   - Sentry error spike (>5% error rate)
   - Vercel deployment failure
   - Uptime monitor failure
   - API health check failure

2. **User Reports:**
   - Support tickets in #support Slack channel
   - Email to support@example.com
   - User feedback in app

3. **Team Observation:**
   - Engineer notices issue during testing
   - Product manager reports customer feedback

**Declaration:**

1. Assess severity using matrix above
2. If P0 or P1, declare incident in #incidents Slack channel:
   ```
   🚨 INCIDENT DECLARED - P1
   Summary: Plan creation failing with 500 error
   Impact: All users unable to create new plans
   Incident Commander: @john.doe
   ```

3. Create incident in incident.io or Jira with unique ID

### Step 2: Assemble Response Team

**P0 (Critical):**
- Incident Commander (on-call engineer)
- Backend Engineer
- Frontend Engineer
- Product Lead
- CTO (notified)

**P1 (High):**
- Incident Commander (on-call engineer)
- Relevant engineer (backend or frontend)
- Engineering Manager

**P2/P3:**
- Assigned engineer only

**Communication Channels:**
- #incidents Slack channel (P0, P1)
- Zoom incident bridge (P0 only)
- Email thread (P2, P3)

### Step 3: Mitigate Impact

**P0 - Immediate Mitigation:**

1. **Rollback to Previous Version (<5 minutes):**
   ```bash
   cd frontend
   vercel rollback https://planning-ui.vercel.app
   ```

2. **Verify Rollback:**
   ```bash
   curl -f https://planning-ui.vercel.app
   curl -f https://planning-ui.vercel.app/plans
   ```

3. **Update Status Page:**
   - Mark service as "Degraded" or "Down"
   - Post update to users

4. **Notify Stakeholders:**
   - Post in #incidents
   - Email CEO, CTO, Product Lead
   - Update incident.io status

**P1 - Urgent Mitigation:**

1. **Option A: Disable Feature via Feature Flag**
   - Go to Vercel → Environment Variables
   - Set relevant feature flag to `false`
   - Redeploy (triggers automatic build)
   - Verify feature disabled

2. **Option B: Rollback**
   - Same as P0 rollback procedure above

3. **Document Workaround:**
   - Post workaround in #support
   - Update help documentation
   - Email affected users (if known)

**P2 - Standard Mitigation:**

1. **Document Workaround:**
   - Create help article with workaround
   - Post in #support channel
   - Add to FAQ

2. **Disable Feature (if appropriate):**
   - Set feature flag to `false`
   - Notify users feature temporarily unavailable

**P3 - Routine Mitigation:**

- No immediate mitigation required
- Add to backlog for next sprint

### Step 4: Investigate Root Cause

**Investigation Steps:**

1. **Check Sentry for Errors:**
   - Review error stack traces
   - Identify affected code paths
   - Check error frequency and affected users

2. **Review Recent Changes:**
   ```bash
   # Check recent deployments
   git log --oneline -10

   # Check diff from previous version
   git diff v1.0.0..v1.0.1
   ```

3. **Check Environment Variables:**
   - Verify Vercel environment variables correct
   - Compare staging vs production configuration
   - Check for missing or misconfigured vars

4. **Review Logs:**
   - Check Vercel deployment logs
   - Review API backend logs
   - Check browser console errors (if client-side)

5. **Reproduce Issue:**
   - Try to reproduce in staging
   - Test with same data/conditions
   - Document reproduction steps

**Investigation Tools:**

- **Sentry:** Error tracking and stack traces
- **Vercel Logs:** Deployment and runtime logs
- **Chrome DevTools:** Network tab, console
- **API Logs:** Backend error logs
- **Vercel Analytics:** Traffic patterns, Web Vitals

### Step 5: Resolve Issue

**For P0/P1 - Hotfix Deployment:**

1. **Create Hotfix Branch:**
   ```bash
   # Branch from production tag
   git checkout v1.0.0
   git checkout -b hotfix/fix-critical-auth-bug
   ```

2. **Implement Fix:**
   ```bash
   # Make minimal changes to fix issue
   # Add test to prevent regression
   git add .
   git commit -m "hotfix: fix authentication token expiry handling"
   ```

3. **Deploy to Staging:**
   ```bash
   git checkout main
   git merge hotfix/fix-critical-auth-bug
   git push origin main
   ```

4. **Verify Fix in Staging:**
   - Test reproduction steps
   - Verify issue resolved
   - Run full smoke tests

5. **Deploy to Production:**
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

6. **Monitor for 1 Hour:**
   - Watch Sentry for errors
   - Check Web Vitals
   - Monitor user feedback in #support

7. **Merge Back to Main:**
   ```bash
   git checkout main
   git merge hotfix/fix-critical-auth-bug
   git push origin main
   ```

**For P2/P3 - Regular Fix:**

1. Create Jira ticket with details
2. Prioritize for next sprint
3. Fix in regular development cycle
4. Include in next scheduled release

### Step 6: Close Incident

**Closure Checklist:**

- [ ] Root cause identified and documented
- [ ] Fix deployed and verified
- [ ] Service fully restored
- [ ] All affected users notified
- [ ] Status page updated to "Operational"
- [ ] Incident.io incident marked as resolved
- [ ] Post-mortem scheduled (P0, P1 only)

**Closure Announcement (in #incidents):**

```
✅ INCIDENT RESOLVED - P1

Incident ID: INC-2024-001
Duration: 45 minutes
Root Cause: API authentication token validation logic error
Resolution: Hotfix v1.0.1 deployed with corrected validation logic
Impact: 127 users unable to login during incident window

Post-mortem scheduled for tomorrow 2pm PST
```

### Step 7: Post-Mortem (P0, P1 Only)

**Schedule Within 48 Hours:**

**Attendees:**
- Incident Commander
- All engineers involved in response
- Product Lead
- Engineering Manager

**Agenda:**

1. **Timeline Review (15 min)**
   - When was incident detected?
   - How long until mitigation?
   - How long until resolution?
   - What was the user impact?

2. **Root Cause Analysis (20 min)**
   - What was the root cause?
   - Why did our tests not catch this?
   - What conditions triggered the issue?

3. **Response Evaluation (15 min)**
   - What went well?
   - What could be improved?
   - Were communication channels effective?

4. **Action Items (10 min)**
   - Preventive measures to avoid recurrence
   - Process improvements
   - Tooling enhancements
   - Documentation updates

**Post-Mortem Document Template:**

```markdown
# Post-Mortem: [Incident Title]

**Incident ID:** INC-2024-001
**Date:** 2024-01-15
**Severity:** P1
**Duration:** 45 minutes
**Attendees:** [Names]

## Summary

[Brief description of incident]

## Timeline

- **14:23 PST:** Incident detected via Sentry alert
- **14:25 PST:** Incident declared in #incidents
- **14:27 PST:** Rollback initiated
- **14:32 PST:** Service restored via rollback
- **14:45 PST:** Root cause identified
- **15:30 PST:** Hotfix deployed
- **16:08 PST:** Incident resolved

## Root Cause

[Detailed explanation of what caused the incident]

## Impact

- **Users Affected:** 127 users
- **Duration:** 45 minutes
- **Functionality:** Login completely broken
- **Data Loss:** None

## Resolution

[How was the issue resolved?]

## What Went Well

- Fast detection (2 minutes via Sentry)
- Quick rollback (5 minutes)
- Clear communication in #incidents

## What Could Be Improved

- Add integration test for token validation
- Improve staging environment parity
- Better error messages to users

## Action Items

1. [ ] Add integration test for token validation (@john.doe, by 2024-01-20)
2. [ ] Update staging environment configuration (@jane.smith, by 2024-01-18)
3. [ ] Add user-friendly error messages (@bob.jones, by 2024-01-25)
4. [ ] Document token expiry behavior (@alice.brown, by 2024-01-17)

## Lessons Learned

[Key takeaways to prevent similar incidents]
```

**Share Post-Mortem:**
- Post in #engineering Slack channel
- Add to team wiki
- Review in next team meeting
- Archive in incident.io

## Communication Templates

### Incident Declaration (Slack)

```
🚨 INCIDENT DECLARED - P1

**Summary:** [Brief description]
**Impact:** [Who/what is affected]
**Status:** Investigating
**Incident Commander:** @engineer.name
**Incident ID:** INC-2024-001

Updates will be posted every 15 minutes.
```

### Status Update (Slack)

```
📊 INCIDENT UPDATE - INC-2024-001 (15 min)

**Status:** Mitigation in progress
**Root Cause:** [Brief description]
**Next Steps:** [What's being done]
**ETA:** [Estimated time to resolution]
```

### Resolution Announcement (Slack)

```
✅ INCIDENT RESOLVED - INC-2024-001

**Duration:** 45 minutes
**Root Cause:** [Brief description]
**Resolution:** [What was done]
**Impact:** [Number of users affected]

Full post-mortem will be shared tomorrow.
```

### User Communication (Email)

```
Subject: Service Disruption - January 15, 2024

Dear Planning UI Users,

We experienced a service disruption today from 2:23 PM to 3:08 PM PST that prevented users from logging in to the Planning UI application.

What happened:
A software update introduced an error in our authentication system that temporarily prevented login.

What we did:
We immediately rolled back the problematic update and deployed a fix. The service is now fully restored.

Impact:
Approximately 127 users were unable to log in during this 45-minute window. No data was lost, and all plans and work items are intact.

Prevention:
We have added additional testing to prevent similar issues in the future and are conducting a full review of our deployment process.

We apologize for any inconvenience this may have caused.

Best regards,
Planning UI Engineering Team
```

## Escalation Paths

### When to Escalate

**To Engineering Manager:**
- P1 incidents lasting >1 hour
- P0 incidents (always)
- Multiple P2 incidents in short period

**To CTO:**
- P0 incidents (always)
- P1 incidents with data loss
- Security incidents
- Incidents with legal implications

**To CEO:**
- P0 incidents affecting all customers
- Security breaches
- Data loss incidents
- Regulatory compliance issues

### Escalation Procedure

1. **Slack Mention:** `@engineering-manager` in #incidents
2. **Phone Call:** If no Slack response within 5 minutes
3. **PagerDuty:** Page on-call manager if critical

## Contact Information

**On-Call Engineer:** See PagerDuty schedule
**Engineering Manager:** manager@example.com
**CTO:** cto@example.com
**Support Team:** #support (Slack)
**Incident Channel:** #incidents (Slack)

## Tools & Access

**Required Access:**
- Vercel dashboard (deployment management)
- Sentry dashboard (error tracking)
- GitHub (code access)
- PagerDuty (incident management)
- Slack #incidents channel

**Tool Links:**
- Vercel: https://vercel.com/dashboard
- Sentry: https://sentry.io
- GitHub: https://github.com/org/planning-ui
- PagerDuty: https://your-org.pagerduty.com
- Incident.io: https://your-org.incident.io

## Appendix: Common Issues

### Issue: White Screen on Production

**Symptoms:** Users see blank white screen
**Root Cause:** Runtime JavaScript error
**Quick Fix:**
1. Check Sentry for JavaScript errors
2. Check browser console
3. Rollback if critical error
**Prevention:** Add more E2E tests

### Issue: API Requests Failing

**Symptoms:** 404 or 500 errors on API calls
**Root Cause:** API base URL misconfigured or backend down
**Quick Fix:**
1. Check Vercel environment variables
2. Verify backend is up
3. Update environment variables if wrong
**Prevention:** Add smoke tests for API connectivity

### Issue: Authentication Loop

**Symptoms:** Users redirected to login repeatedly
**Root Cause:** Token expiry or validation issue
**Quick Fix:**
1. Check token expiry logic
2. Clear localStorage in browser
3. Re-generate tokens if needed
**Prevention:** Add token refresh logic

### Issue: Slow Performance

**Symptoms:** Page load times >5 seconds
**Root Cause:** Large bundle size or API slowness
**Quick Fix:**
1. Check bundle size in Vercel
2. Check API response times
3. Enable CDN caching
**Prevention:** Monitor bundle size in CI/CD

## Revision History

- **2026-02-09:** Initial version created
- Next update: After first P0/P1 incident (incorporate learnings)
