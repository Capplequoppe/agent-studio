# Task 1.8: Error Boundary Hierarchy

## Status
Not Started

## Description

Implement a hierarchical error boundary system with root, route, section, and widget error boundaries to prevent full app crashes and provide graceful fallback UI. This addresses **Critical Finding C-5** (no error boundary strategy) by establishing comprehensive error handling at multiple levels.

Error boundary hierarchy provides:
- **Root Error Boundary:** Catches all unhandled errors (last line of defense)
- **Route Error Boundaries:** Isolate errors to specific routes
- **Section Error Boundaries:** Isolate errors to specific page sections
- **Widget Error Boundaries:** Isolate errors to individual components
- **Error Reporting:** Automatic error logging to Sentry (observability)

## Acceptance Criteria

- [ ] Create `frontend/src/components/error-boundaries/RootErrorBoundary.tsx`
- [ ] Create `frontend/src/components/error-boundaries/RouteErrorBoundary.tsx`
- [ ] Create `frontend/src/components/error-boundaries/SectionErrorBoundary.tsx`
- [ ] Create `frontend/src/components/error-boundaries/WidgetErrorBoundary.tsx`
- [ ] Create fallback UI components for each boundary level
- [ ] Integrate error boundaries into App.tsx (root level)
- [ ] Integrate error boundaries into route definitions (route level)
- [ ] Add error reporting to Sentry (if configured)
- [ ] Document error boundary strategy in `frontend/ERROR_HANDLING.md`
- [ ] Add error boundary reset functionality (user can retry)
- [ ] Export error boundaries from `frontend/src/components/error-boundaries/index.ts`
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] Unit tests for error boundary fallback rendering

## Implementation Steps

### 1. Install Error Boundary Dependencies

```bash
cd frontend
pnpm add react-error-boundary
pnpm add @sentry/react  # Optional: for error reporting
```

### 2. Create Root Error Boundary (Full App Fallback)

Create `frontend/src/components/error-boundaries/RootErrorBoundary.tsx`:

```typescript
import { Component, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { env } from '../../config/env';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Root error boundary - catches all unhandled errors
 * Shows full-page fallback UI
 */
export class RootErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console in development
    if (env.app.debugMode) {
      console.error('[Root Error Boundary]', error, errorInfo);
    }

    // Report error to Sentry in production
    if (env.sentry.dsn) {
      Sentry.captureException(error, {
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
      });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-2xl w-full p-8">
            <div className="bg-white border-2 border-red-200 rounded-lg p-8 shadow-lg">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-red-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Application Error
                  </h1>
                  <p className="text-gray-600">
                    Something went wrong. We've been notified and are working on a fix.
                  </p>
                </div>
              </div>

              {env.app.debugMode && this.state.error && (
                <details className="mb-6">
                  <summary className="cursor-pointer text-sm font-medium text-gray-700 mb-2">
                    Error Details
                  </summary>
                  <div className="bg-gray-50 border border-gray-200 rounded p-4">
                    <p className="font-mono text-xs text-red-600">
                      {this.state.error.message}
                    </p>
                    <pre className="mt-2 font-mono text-xs text-gray-600 overflow-auto">
                      {this.state.error.stack}
                    </pre>
                  </div>
                </details>
              )}

              <div className="flex gap-4">
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium"
                >
                  Reload Page
                </button>
                <button
                  onClick={this.handleReset}
                  className="px-6 py-3 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 font-medium"
                >
                  Try Again
                </button>
                <a
                  href="/"
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-medium"
                >
                  Go Home
                </a>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 3. Create Route Error Boundary (Per-Route Fallback)

Create `frontend/src/components/error-boundaries/RouteErrorBoundary.tsx`:

```typescript
import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import * as Sentry from '@sentry/react';
import { env } from '../../config/env';
import { useEffect } from 'react';

/**
 * Route error boundary - catches errors in specific routes
 * Shows page-level fallback UI (within app layout)
 */
export function RouteErrorBoundary() {
  const error = useRouteError();

  useEffect(() => {
    // Report error to Sentry
    if (env.sentry.dsn) {
      Sentry.captureException(error);
    }

    // Log error in development
    if (env.app.debugMode) {
      console.error('[Route Error Boundary]', error);
    }
  }, [error]);

  let errorMessage = 'An unexpected error occurred';
  let errorDetails: string | undefined;
  let statusCode: number | undefined;

  if (isRouteErrorResponse(error)) {
    statusCode = error.status;
    errorMessage = error.statusText || 'Route error';
    errorDetails = error.data?.message;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack;
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-lg p-8">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
            <svg
              className="w-5 h-5 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>

          <div className="flex-1">
            {statusCode && (
              <div className="text-sm font-mono text-red-600 mb-2">
                Error {statusCode}
              </div>
            )}

            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {errorMessage}
            </h2>

            <p className="text-gray-700 mb-4">
              This page encountered an error. Please try refreshing or return to the home page.
            </p>

            {env.app.debugMode && errorDetails && (
              <details className="mb-4">
                <summary className="cursor-pointer text-sm text-red-600 font-medium">
                  Error Details
                </summary>
                <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto">
                  {errorDetails}
                </pre>
              </details>
            )}

            <div className="flex gap-4">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Reload Page
              </button>
              <Link
                to="/"
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
              >
                Go Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### 4. Create Section Error Boundary (Per-Section Fallback)

Create `frontend/src/components/error-boundaries/SectionErrorBoundary.tsx`:

```typescript
import { Component, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';
import { env } from '../../config/env';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  sectionName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Section error boundary - catches errors in page sections
 * Shows inline fallback UI (doesn't affect rest of page)
 */
export class SectionErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const { sectionName } = this.props;

    // Log error in development
    if (env.app.debugMode) {
      console.error(`[Section Error Boundary: ${sectionName}]`, error, errorInfo);
    }

    // Report error to Sentry
    if (env.sentry.dsn) {
      Sentry.captureException(error, {
        tags: {
          section: sectionName || 'unknown',
        },
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
      });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="border border-red-200 rounded-lg p-6 bg-red-50">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>

            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">
                {this.props.sectionName || 'Section'} Error
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                This section encountered an error and couldn't load.
              </p>

              {env.app.debugMode && this.state.error && (
                <details className="mb-3">
                  <summary className="cursor-pointer text-xs text-red-600">
                    Error details
                  </summary>
                  <pre className="mt-2 p-2 bg-red-100 rounded text-xs overflow-auto">
                    {this.state.error.message}
                  </pre>
                </details>
              )}

              <button
                onClick={this.handleReset}
                className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 5. Create Widget Error Boundary (Per-Widget Fallback)

Create `frontend/src/components/error-boundaries/WidgetErrorBoundary.tsx`:

```typescript
import { Component, type ReactNode } from 'react';
import { env } from '../../config/env';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  widgetName?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Widget error boundary - catches errors in small UI widgets
 * Shows minimal inline error (doesn't report to Sentry)
 */
export class WidgetErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Only log in development (don't report to Sentry for widget errors)
    if (env.app.debugMode) {
      console.error(`[Widget Error Boundary: ${this.props.widgetName}]`, error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="inline-flex items-center gap-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
          <svg
            className="w-4 h-4 text-yellow-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <span className="text-yellow-800">
            {this.props.widgetName || 'Widget'} error
          </span>
          <button
            onClick={this.handleReset}
            className="text-xs text-yellow-700 underline hover:text-yellow-900"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 6. Integrate Error Boundaries into App

Update `frontend/src/main.tsx`:

```typescript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RootErrorBoundary } from './components/error-boundaries/RootErrorBoundary';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>
);
```

Update `frontend/src/App.tsx` (route-level error boundaries already added in Task 1.4):

```typescript
// Route error boundaries are defined in route definitions (errorElement prop)
// See Task 1.4 for implementation
```

### 7. Document Error Boundary Strategy

Create `frontend/ERROR_HANDLING.md`:

```markdown
# Error Handling Strategy

The Planning UI uses a **hierarchical error boundary system** to gracefully handle errors at multiple levels.

## Error Boundary Hierarchy

### 1. Root Error Boundary
- **Scope:** Entire application
- **Fallback:** Full-page error screen
- **Behavior:** Shows "Application Error" message, offers reload
- **Reporting:** Reports to Sentry (if configured)

### 2. Route Error Boundary
- **Scope:** Individual routes
- **Fallback:** Page-level error message (within app layout)
- **Behavior:** Shows "Page Error" message, offers reload or go home
- **Reporting:** Reports to Sentry

### 3. Section Error Boundary
- **Scope:** Page sections (e.g., sidebar, main content)
- **Fallback:** Inline error message (doesn't affect rest of page)
- **Behavior:** Shows "Section Error" message, offers retry
- **Reporting:** Reports to Sentry

### 4. Widget Error Boundary
- **Scope:** Small UI widgets (e.g., badges, tooltips)
- **Fallback:** Minimal inline error
- **Behavior:** Shows "Widget error" with retry button
- **Reporting:** Logs to console only (not Sentry)

## Usage Examples

### Route Level (Automatic)

Route error boundaries are configured in App.tsx:

```typescript
<Route path="/plans" errorElement={<RouteErrorBoundary />}>
  <Route index element={<PlansPage />} />
</Route>
```

### Section Level

Wrap page sections that may fail independently:

```typescript
function PlanDetailPage() {
  return (
    <div>
      <SectionErrorBoundary sectionName="Plan Header">
        <PlanHeader />
      </SectionErrorBoundary>

      <SectionErrorBoundary sectionName="Work Items List">
        <WorkItemsList />
      </SectionErrorBoundary>
    </div>
  );
}
```

### Widget Level

Wrap small widgets that shouldn't crash the page:

```typescript
function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div>
      <h3>{plan.title}</h3>

      <WidgetErrorBoundary widgetName="Status Badge">
        <StatusBadge status={plan.status} />
      </WidgetErrorBoundary>
    </div>
  );
}
```

## When to Use Each Level

| Level  | Use When                                      | Example                          |
|--------|-----------------------------------------------|----------------------------------|
| Root   | Entire app crashes                            | Uncaught error in App.tsx        |
| Route  | Specific page crashes                         | PlansPage throws error           |
| Section| Part of page crashes, rest should still work | WorkItemsList API fails          |
| Widget | Small component crashes                       | Badge rendering error            |

## Error Reporting

### Sentry Integration

Errors are automatically reported to Sentry (if `VITE_SENTRY_DSN` is configured):

- **Root errors:** Reported with full context
- **Route errors:** Reported with route context
- **Section errors:** Reported with section name tag
- **Widget errors:** NOT reported (too noisy)

### Development Logging

In development mode (`VITE_DEBUG_MODE=true`):
- All errors logged to console
- Error details shown in fallback UI
- Stack traces visible

### Production Behavior

In production mode:
- Errors reported to Sentry
- User-friendly error messages (no stack traces)
- Reload/retry options provided

## Best Practices

1. **Use the Right Level:**
   - Don't wrap entire app in SectionErrorBoundary (use Route)
   - Don't wrap small widgets in RootErrorBoundary (use Widget)

2. **Provide Context:**
   - Always set `sectionName` or `widgetName` props
   - Helps with debugging and error reports

3. **Custom Fallbacks:**
   - Provide custom fallback UI when default isn't appropriate
   ```typescript
   <SectionErrorBoundary
     sectionName="Chart"
     fallback={<div>Chart unavailable</div>}
   >
     <LineChart data={data} />
   </SectionErrorBoundary>
   ```

4. **Don't Overuse:**
   - Error boundaries are for unexpected errors
   - Use proper error handling for expected errors (e.g., 404 responses)
```

### 8. Export Error Boundaries

Create `frontend/src/components/error-boundaries/index.ts`:

```typescript
export * from './RootErrorBoundary';
export * from './RouteErrorBoundary';
export * from './SectionErrorBoundary';
export * from './WidgetErrorBoundary';
```

### 9. Write Unit Tests

Create `frontend/src/components/error-boundaries/__tests__/SectionErrorBoundary.test.tsx`:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SectionErrorBoundary } from '../SectionErrorBoundary';

function ThrowError() {
  throw new Error('Test error');
}

describe('SectionErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <SectionErrorBoundary sectionName="Test">
        <div>Content</div>
      </SectionErrorBoundary>
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('renders fallback when error occurs', () => {
    // Suppress console.error for this test
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary sectionName="Test Section">
        <ThrowError />
      </SectionErrorBoundary>
    );

    expect(screen.getByText(/Test Section Error/i)).toBeInTheDocument();
    expect(screen.getByText(/encountered an error/i)).toBeInTheDocument();
  });

  it('renders custom fallback when provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary
        sectionName="Test"
        fallback={<div>Custom fallback</div>}
      >
        <ThrowError />
      </SectionErrorBoundary>
    );

    expect(screen.getByText('Custom fallback')).toBeInTheDocument();
  });
});
```

## Additional Notes

### Error Boundary Limitations

**Cannot catch:**
- Event handlers (use try/catch)
- Async code (use try/catch or error states)
- Server-side rendering
- Errors in error boundary itself

**Can catch:**
- Rendering errors
- Lifecycle method errors
- Constructor errors in child components

### Sentry Integration

Initialize Sentry in `frontend/src/main.tsx`:

```typescript
import * as Sentry from '@sentry/react';
import { env } from './config/env';

if (env.sentry.dsn) {
  Sentry.init({
    dsn: env.sentry.dsn,
    environment: env.sentry.environment,
    integrations: [
      new Sentry.BrowserTracing(),
      new Sentry.Replay(),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
  });
}
```

### React Query Error Handling

React Query handles API errors differently:

```typescript
const { data, error } = usePlans();

if (error) {
  // This is NOT caught by error boundaries
  // Handle with conditional rendering
  return <div>Error: {error.message}</div>;
}
```

Error boundaries only catch **rendering errors**, not **data fetching errors**.

## Test Cases

### Section Error Boundary - Renders Children
1. Render `<SectionErrorBoundary><div>Content</div></SectionErrorBoundary>`
2. Verify "Content" renders

### Section Error Boundary - Catches Error
1. Render `<SectionErrorBoundary><ThrowError /></SectionErrorBoundary>`
2. Verify fallback UI renders
3. Verify "Section Error" message shown

### Section Error Boundary - Reset
1. Trigger error
2. Verify fallback renders
3. Click "Try Again" button
4. Verify children re-render (if error is resolved)

### Root Error Boundary - Sentry Reporting
1. Configure Sentry DSN
2. Trigger error in root boundary
3. Verify error reported to Sentry with full context

## How It Contributes to the Overall Execution Plan

Error boundary hierarchy provides **graceful degradation** that:
- **Prevents Full Crashes:** Isolated errors don't crash entire app
- **Improves UX:** Users can continue working even when sections fail
- **Enables Debugging:** Errors reported to Sentry with context
- **Reduces Support Load:** Users can self-recover with reload/retry

**Unblocks:**
- All implementation phases (all features benefit from error boundaries)
- Production deployments (graceful error handling is production-ready requirement)
- User confidence (app doesn't crash unexpectedly)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### Clean Architecture
- **Presentation Layer:** Error boundaries are UI concerns (outermost layer)
- **Separation of Concerns:** Error handling separated from business logic

### Clean Code
- **Fail Gracefully:** Don't crash, show helpful error messages
- **User-Focused:** Error messages guide users to recovery (reload, retry, go home)
- **Defensive Programming:** Assume components may fail, provide fallbacks

### SOLID Principles
- **SRP:** Each error boundary has single responsibility (one level of error handling)
- **OCP:** Easy to add new error boundary levels without modifying existing ones

## References

- React Error Boundaries: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
- Sentry React SDK: https://docs.sentry.io/platforms/javascript/guides/react/
- react-error-boundary: https://github.com/bvaughn/react-error-boundary
