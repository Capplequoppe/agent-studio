# Task 0.4: Security Hardening

## Status
✅ **Complete** (2026-02-09)

## Description

Implement comprehensive security hardening measures to protect against common web vulnerabilities and ensure the application meets production security standards. This addresses **Critical Finding C-22** (No Security Hardening) and multiple security-related findings (C-9 XSS, C-10 Path Traversal).

Security hardening includes:
- **Content Security Policy (CSP):** Prevent XSS attacks by restricting resource loading
- **Dependency Scanning:** Automated vulnerability detection in npm packages
- **HTTPS Enforcement:** Ensure all traffic is encrypted
- **CORS Configuration:** Verify cross-origin resource sharing settings
- **Security Headers:** HSTS, X-Frame-Options, X-Content-Type-Options
- **Input Sanitization:** Prevent XSS in user-generated content (markdown)

## Acceptance Criteria

- [ ] CSP headers configured and deployed to staging/production
- [ ] Automated dependency scanning integrated in CI/CD pipeline
- [ ] HTTPS enforced with HSTS headers (production only)
- [ ] CORS configuration verified to only allow expected origins
- [ ] Security headers added (X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
- [ ] Markdown sanitization implemented using `rehype-sanitize`
- [ ] `pnpm audit` passing with no critical or high vulnerabilities
- [ ] Security.txt file created at `/.well-known/security.txt`
- [ ] Security policy documented in SECURITY.md
- [ ] Penetration testing checklist completed

## Implementation Steps

### 1. Configure Content Security Policy (CSP)

Create `frontend/public/_headers` (for Netlify/Vercel):

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://api.example.com https://o0.ingest.sentry.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```

For production, add HSTS:

```
/*
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

**CSP Breakdown:**
- `default-src 'self'` - Only load resources from same origin
- `script-src 'self' 'unsafe-inline'` - Allow inline scripts (needed for React)
- `connect-src 'self' https://api.example.com` - Allow API and Sentry requests
- `frame-ancestors 'none'` - Prevent clickjacking (equivalent to X-Frame-Options: DENY)
- `base-uri 'self'` - Prevent base tag injection
- `form-action 'self'` - Prevent form submission to external sites

### 2. Implement Markdown Sanitization

Install `rehype-sanitize`:

```bash
cd frontend
pnpm add rehype-sanitize
```

Create `frontend/src/components/MarkdownRenderer.tsx`:

```typescript
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { useMemo } from 'react';

interface Props {
  content: string;
  className?: string;
}

/**
 * Renders markdown with XSS protection via rehype-sanitize
 */
export function MarkdownRenderer({ content, className }: Props) {
  // Memoize to prevent re-rendering on every parent render
  const sanitizedContent = useMemo(() => content, [content]);

  // Custom sanitization schema (allow only safe HTML)
  const sanitizeSchema = useMemo(
    () => ({
      ...defaultSchema,
      attributes: {
        ...defaultSchema.attributes,
        // Allow class names for syntax highlighting
        code: [...(defaultSchema.attributes?.code || []), 'className'],
      },
      // Disallow potentially dangerous tags
      tagNames: defaultSchema.tagNames?.filter(
        (tag) => !['iframe', 'object', 'embed', 'script'].includes(tag)
      ),
    }),
    []
  );

  return (
    <ReactMarkdown
      className={className}
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}
    >
      {sanitizedContent}
    </ReactMarkdown>
  );
}
```

### 3. Set Up Dependency Scanning in CI/CD

Update `.github/workflows/frontend-ci.yml`:

```yaml
  security-scan:
    name: Security Scan
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 8

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'pnpm'
          cache-dependency-path: 'frontend/pnpm-lock.yaml'

      - name: Install dependencies
        working-directory: ./frontend
        run: pnpm install --frozen-lockfile

      - name: Run npm audit
        working-directory: ./frontend
        run: |
          # Audit production dependencies
          pnpm audit --production --audit-level=high

      - name: Run Snyk security scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high --all-projects
          command: test

      - name: Upload Snyk results to GitHub
        uses: github/codeql-action/upload-sarif@v2
        if: always()
        with:
          sarif_file: snyk.sarif
```

### 4. Create Security Policy

Create `SECURITY.md` in repository root:

```markdown
# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x     | :white_check_mark: |
| < 1.0   | :x:                |

## Reporting a Vulnerability

**DO NOT** create a public GitHub issue for security vulnerabilities.

Instead, please report security vulnerabilities to:
- **Email:** security@example.com
- **Response Time:** We aim to respond within 48 hours

Please include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if available)

## Security Measures

- **Dependency Scanning:** Automated daily scans via Snyk
- **CSP Headers:** Content Security Policy prevents XSS attacks
- **HTTPS Only:** All traffic encrypted with TLS 1.3
- **Markdown Sanitization:** User-generated markdown sanitized via rehype-sanitize
- **Regular Audits:** Quarterly security audits of dependencies

## Security Best Practices for Contributors

- Never commit secrets (API keys, tokens) to the repository
- Run `pnpm audit` before submitting PRs
- Use environment variables for configuration (see .env.example)
- Sanitize all user input before rendering
- Follow OWASP Top 10 guidelines
```

### 5. Create Security.txt

Create `frontend/public/.well-known/security.txt`:

```
Contact: security@example.com
Expires: 2027-01-01T00:00:00.000Z
Preferred-Languages: en
Canonical: https://planning-ui.example.com/.well-known/security.txt
Policy: https://github.com/your-org/planning-ui/blob/main/SECURITY.md
```

### 6. Configure CORS in Backend

**Note:** This is backend configuration, but verify it exists.

Backend should have:

```typescript
// src/main.ts (NestJS backend)
app.enableCors({
  origin: [
    'http://localhost:5173', // Development
    'https://planning-ui-staging.vercel.app', // Staging
    'https://planning-ui.vercel.app', // Production
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-ID'],
});
```

### 7. Add Pre-Commit Hook for Secret Scanning

Install `gitleaks`:

```bash
# Install gitleaks (one-time setup)
brew install gitleaks  # macOS
# or download from https://github.com/gitleaks/gitleaks

# Create pre-commit hook
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
gitleaks protect --staged --verbose --redact
EOF

chmod +x .git/hooks/pre-commit
```

### 8. Implement Rate Limiting (Frontend Side)

Create `frontend/src/lib/rate-limiter.ts`:

```typescript
/**
 * Simple client-side rate limiter to prevent abuse
 */
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  /**
   * Check if request is allowed
   * @param key - Unique key (e.g., 'api:create-plan')
   * @param maxRequests - Max requests per window
   * @param windowMs - Time window in milliseconds
   */
  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const timestamps = this.requests.get(key) || [];

    // Remove timestamps outside the window
    const validTimestamps = timestamps.filter((ts) => now - ts < windowMs);

    if (validTimestamps.length >= maxRequests) {
      return false;
    }

    validTimestamps.push(now);
    this.requests.set(key, validTimestamps);
    return true;
  }
}

export const rateLimiter = new RateLimiter();
```

Usage in API client:

```typescript
// Before making expensive API calls
if (!rateLimiter.isAllowed('api:create-plan', 10, 60000)) {
  throw new Error('Rate limit exceeded. Please try again in a minute.');
}
```

## Additional Notes

### CSP Violation Reporting

To monitor CSP violations, add `report-uri` directive:

```
Content-Security-Policy: ... report-uri https://example.com/api/csp-report
```

Backend should log CSP violation reports for analysis.

### HTTPS Enforcement

In production:
1. Vercel/Netlify automatically provides HTTPS
2. Force HTTPS redirect in hosting settings
3. Add HSTS header to prevent downgrade attacks

### Dependency Update Strategy

- **Automated Updates:** Use Dependabot to create PRs for dependency updates
- **Review Schedule:** Review and merge dependency updates weekly
- **Critical Patches:** Apply critical security patches within 24 hours

### Penetration Testing Checklist

Before production launch:
- [ ] XSS testing (user input, markdown, URL parameters)
- [ ] CSRF testing (verify CSRF tokens on state-changing operations)
- [ ] Authentication testing (session fixation, session timeout)
- [ ] Authorization testing (privilege escalation, IDOR)
- [ ] Injection testing (SQL injection in backend, XSS in frontend)
- [ ] Security headers testing (verify CSP, HSTS, X-Frame-Options)

## Test Cases

### CSP Headers Present
1. Deploy to staging
2. Open browser DevTools → Network tab
3. Check response headers for `Content-Security-Policy`
4. Verify CSP includes `default-src 'self'`

### CSP Blocks Inline Scripts
1. Add inline script tag: `<script>alert('XSS')</script>`
2. Render in MarkdownRenderer component
3. Verify CSP blocks execution (console error)
4. Verify alert does not appear

### Markdown Sanitization
1. Create work item with malicious markdown: `<img src=x onerror=alert('XSS')>`
2. Render in work item detail
3. Verify `onerror` handler is stripped
4. Verify no alert appears

### Dependency Scan Fails on Vulnerable Package
1. Install a package with known vulnerability: `pnpm add old-vulnerable-package`
2. Run `pnpm audit`
3. Verify audit fails with error
4. Run CI pipeline
5. Verify security scan job fails

### HTTPS Redirect
1. Visit staging URL with `http://` (not `https://`)
2. Verify browser redirects to `https://`
3. Verify HSTS header present (forces HTTPS for future requests)

## How It Contributes to the Overall Execution Plan

This task establishes **security baseline** that prevents:
- **XSS Attacks:** CSP + markdown sanitization prevent script injection
- **Dependency Vulnerabilities:** Automated scanning catches vulnerable packages before deployment
- **Man-in-the-Middle Attacks:** HTTPS + HSTS protect data in transit
- **Clickjacking:** X-Frame-Options prevents embedding in malicious iframes

**Unblocks:**
- All implementation phases (security is foundational)
- Production launch (cannot deploy without security hardening)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Security is an outer-layer infrastructure concern
- **Defense in Depth:** Multiple layers of security (CSP, sanitization, HTTPS, dependency scanning)

### SOLID Principles
- **Single Responsibility Principle:** Each security measure has one responsibility (CSP for XSS, HTTPS for encryption, sanitization for user input)
- **Open/Closed Principle:** New security measures can be added without modifying existing ones

### Clean Code
- **Security by Default:** Safe defaults (CSP, sanitization) prevent vulnerabilities
- **Fail Securely:** If sanitization fails, reject the input (don't render unsafe content)
- **Explicit Over Implicit:** Security.txt and SECURITY.md make security policy explicit
