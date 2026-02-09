# Task 0.3: Observability & Monitoring

## Status
✅ **Complete** (2026-02-09)

## Description

Integrate comprehensive observability and monitoring tools to track errors, performance, and user analytics in production. This addresses **Critical Finding C-21** (No Observability/Monitoring) and enables teams to identify and resolve issues before they impact users.

Observability includes:
- **Error Tracking:** Sentry for capturing and triaging runtime errors
- **Performance Monitoring:** Web Vitals (LCP, FID, CLS) tracking
- **User Analytics:** Basic usage analytics (page views, user flows)
- **Structured Logging:** Client-side logging with correlation IDs

## Acceptance Criteria

- [x] Sentry SDK integrated for error tracking
- [x] Sentry source maps uploaded for readable stack traces
- [x] Web Vitals tracking implemented (INP, LCP, CLS, TTFB)
- [x] Performance metrics sent to Sentry
- [ ] User analytics integrated (page views, feature usage) - Deferred to Phase 8
- [x] Structured logging utility created with log levels (debug, info, warn, error)
- [x] Correlation IDs added to all API requests and logs
- [x] Sensitive data redaction implemented (PII, tokens)
- [ ] Error boundary integration with Sentry error reporting - Deferred to Phase 1
- [ ] Sentry dashboard configured with alerts for critical errors - Requires Sentry account setup
- [ ] Documentation added explaining how to view errors and metrics - Deferred

## Implementation Steps

### 1. Install Sentry SDK

```bash
cd frontend
pnpm add @sentry/react @sentry/vite-plugin
```

### 2. Configure Sentry in Vite

Update `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';

export default defineConfig({
  plugins: [
    react(),
    sentryVitePlugin({
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      sourcemaps: {
        assets: './dist/assets/**',
      },
    }),
  ],
  build: {
    sourcemap: true, // Required for Sentry source maps
  },
});
```

### 3. Initialize Sentry in App

Create `frontend/src/lib/sentry.ts`:

```typescript
import * as Sentry from '@sentry/react';
import { env } from '../config/env';

export function initSentry(): void {
  if (!env.sentry.dsn) {
    console.warn('[SENTRY] DSN not configured, error tracking disabled');
    return;
  }

  Sentry.init({
    dsn: env.sentry.dsn,
    environment: env.sentry.environment,
    release: env.app.version,

    // Performance Monitoring
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true, // Redact PII
        blockAllMedia: true,
      }),
    ],

    // Sample rate for performance monitoring
    tracesSampleRate: env.sentry.environment === 'production' ? 0.1 : 1.0,

    // Sample rate for session replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0, // Capture all sessions with errors

    // Ignore known errors
    ignoreErrors: [
      'ResizeObserver loop limit exceeded',
      'Non-Error promise rejection captured',
    ],

    // Filter sensitive data
    beforeSend(event, hint) {
      // Redact sensitive data from error messages
      if (event.message) {
        event.message = redactSensitiveData(event.message);
      }

      // Remove sensitive request headers
      if (event.request?.headers) {
        delete event.request.headers['Authorization'];
        delete event.request.headers['Cookie'];
      }

      return event;
    },
  });

  console.log('[SENTRY] Initialized:', {
    environment: env.sentry.environment,
    release: env.app.version,
  });
}

function redactSensitiveData(message: string): string {
  // Redact tokens, emails, etc.
  return message
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_REDACTED]')
    .replace(/\b(Bearer|Token)\s+[\w-]+/g, '$1 [REDACTED]');
}
```

### 4. Integrate Sentry with Error Boundaries

Update `frontend/src/components/ErrorBoundary.tsx`:

```typescript
import * as Sentry from '@sentry/react';
import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Send error to Sentry
    Sentry.captureException(error, {
      contexts: {
        react: {
          componentStack: errorInfo.componentStack,
        },
      },
    });

    console.error('[ERROR_BOUNDARY]', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-boundary">
          <h1>Something went wrong</h1>
          <p>We've been notified and are working on a fix.</p>
          <button onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 5. Implement Web Vitals Tracking

Create `frontend/src/lib/web-vitals.ts`:

```typescript
import * as Sentry from '@sentry/react';
import { onCLS, onFID, onLCP, onTTFB, type Metric } from 'web-vitals';

export function initWebVitals(): void {
  onCLS(sendToAnalytics);
  onFID(sendToAnalytics);
  onLCP(sendToAnalytics);
  onTTFB(sendToAnalytics);
}

function sendToAnalytics(metric: Metric): void {
  // Send to Sentry
  Sentry.metrics.distribution(metric.name, metric.value, {
    unit: 'millisecond',
    tags: {
      rating: metric.rating,
    },
  });

  // Log to console in development
  if (import.meta.env.DEV) {
    console.log('[WEB_VITALS]', metric.name, metric.value, metric.rating);
  }

  // Send to custom analytics endpoint (optional)
  if (window.gtag) {
    window.gtag('event', metric.name, {
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      metric_id: metric.id,
      metric_value: metric.value,
      metric_delta: metric.delta,
    });
  }
}
```

### 6. Create Structured Logging Utility

Create `frontend/src/lib/logger.ts`:

```typescript
import * as Sentry from '@sentry/react';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private correlationId: string | null = null;

  setCorrelationId(id: string): void {
    this.correlationId = id;
  }

  debug(message: string, context?: LogContext): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: LogContext): void {
    this.log('error', message, { ...context, error });

    if (error) {
      Sentry.captureException(error, {
        contexts: {
          custom: context,
        },
      });
    }
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    const logData = {
      level,
      message,
      correlationId: this.correlationId,
      timestamp: new Date().toISOString(),
      ...context,
    };

    // Console output in development
    if (import.meta.env.DEV) {
      console[level === 'debug' ? 'log' : level]('[LOG]', logData);
    }

    // Send structured logs to backend (optional)
    if (level === 'error' || level === 'warn') {
      this.sendToBackend(logData);
    }
  }

  private sendToBackend(logData: object): void {
    // Send logs to backend logging endpoint
    fetch('/api/v1/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {
      // Silently fail if logging endpoint is unavailable
    });
  }
}

export const logger = new Logger();
```

### 7. Add Correlation IDs to API Requests

Update `frontend/src/api/planning-client.ts`:

```typescript
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../lib/logger';

export const planningClient = axios.create({
  baseURL: env.api.baseUrl,
  timeout: 30000,
});

// Add correlation ID to all requests
planningClient.interceptors.request.use((config) => {
  const correlationId = uuidv4();
  config.headers['X-Correlation-ID'] = correlationId;
  logger.setCorrelationId(correlationId);
  return config;
});

// Log errors with correlation ID
planningClient.interceptors.response.use(
  (response) => response,
  (error) => {
    logger.error('API request failed', error, {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
    });
    return Promise.reject(error);
  }
);
```

### 8. Initialize Observability on App Startup

Update `frontend/src/main.tsx`:

```typescript
import { validateEnv } from './config/env';
import { initSentry } from './lib/sentry';
import { initWebVitals } from './lib/web-vitals';

// Initialize observability
validateEnv();
initSentry();
initWebVitals();

// ... rest of app initialization
```

### 9. Configure Sentry Alerts

In Sentry dashboard:
1. Navigate to **Alerts** → **Create Alert Rule**
2. Create alert for:
   - **Critical Errors:** 10+ errors in 5 minutes
   - **Performance Regression:** LCP > 2.5s for 10% of users
   - **High Error Rate:** Error rate > 5% over 15 minutes

## Additional Notes

### Privacy and GDPR Compliance

- **Session Replay:** Mask all text and block media by default to prevent PII leakage
- **User Consent:** Consider adding opt-out for analytics in production
- **Data Retention:** Configure Sentry to delete old events after 90 days

### Cost Considerations

- **Sentry Free Tier:** 5,000 errors/month, 10,000 performance units/month
- **Estimated Usage:** ~500 errors/month (staging + production), ~3,000 performance units/month
- **Cost:** Free tier should be sufficient for MVP; paid plan ($26/month) if needed

### Alternative Tools

- **Error Tracking:** Rollbar, Bugsnag, LogRocket
- **Analytics:** Plausible Analytics (privacy-focused), Fathom Analytics, Matomo
- **Performance:** Google Analytics 4, New Relic Browser, Datadog RUM

## Test Cases

### Error Tracking
1. Throw an error in a component: `throw new Error('Test error')`
2. Trigger the error in the UI
3. Verify error appears in Sentry dashboard
4. Verify stack trace includes source-mapped file paths (not minified)

### Web Vitals Tracking
1. Navigate to a page with images
2. Wait for page load
3. Check browser console for Web Vitals logs
4. Verify metrics sent to Sentry (check Sentry Performance tab)

### Correlation ID
1. Make an API request
2. Check network tab for `X-Correlation-ID` header
3. Verify correlation ID appears in Sentry error context

### Sensitive Data Redaction
1. Trigger an error with an email in the message: `throw new Error('User email@example.com not found')`
2. Check Sentry dashboard
3. Verify email is redacted: `User [EMAIL_REDACTED] not found`

## How It Contributes to the Overall Execution Plan

This task establishes **production readiness** by enabling:
- **Proactive Error Detection:** Catch errors before users report them
- **Performance Regression Detection:** Identify slow pages and optimize
- **User Behavior Insights:** Understand which features users actually use
- **Debugging:** Correlation IDs and structured logs enable fast root cause analysis

**Unblocks:**
- Task 0.10: Deployment Strategy (observability needed to monitor deployments)
- Phase 10: Polish & Mobile (performance metrics guide optimization priorities)
- Post-MVP iterations (analytics show which features to prioritize)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Observability is an outer-layer infrastructure concern
- **Dependency Rule:** Domain logic never imports Sentry or analytics; only infrastructure layer reports events

### SOLID Principles
- **Single Responsibility Principle:** Each utility has one responsibility (Sentry for errors, logger for structured logging, Web Vitals for performance)
- **Open/Closed Principle:** New analytics providers can be added without modifying existing integrations

### Clean Code
- **Explicit Over Implicit:** Structured logging makes it clear what data is being logged
- **Privacy by Default:** Sensitive data redaction prevents accidental PII leakage
- **Fail Gracefully:** Logging and analytics failures don't break the app
