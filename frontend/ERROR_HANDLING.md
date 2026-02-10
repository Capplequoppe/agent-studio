# Error Handling Strategy

The Planning UI uses a **hierarchical error boundary system** to gracefully handle errors at multiple levels.

## Error Boundary Hierarchy

### 1. Root Error Boundary
- **Scope:** Entire application
- **Fallback:** Full-page error screen
- **Behavior:** Shows "Application Error" message, offers reload/retry/go home
- **Reporting:** Reports to Sentry (if configured)
- **Location:** Wraps entire app in `main.tsx`

### 2. Route Error Boundary
- **Scope:** Individual routes
- **Fallback:** Page-level error message (within app layout)
- **Behavior:** Shows "Page Error" message, offers reload or go home
- **Reporting:** Reports to Sentry
- **Location:** Configured via `errorElement` prop in route definitions

### 3. Section Error Boundary
- **Scope:** Page sections (e.g., sidebar, main content)
- **Fallback:** Inline error message (doesn't affect rest of page)
- **Behavior:** Shows "Section Error" message, offers retry
- **Reporting:** Reports to Sentry with section name tag
- **Location:** Manually wrapped around page sections

### 4. Widget Error Boundary
- **Scope:** Small UI widgets (e.g., badges, tooltips)
- **Fallback:** Minimal inline error
- **Behavior:** Shows "Widget error" with retry button
- **Reporting:** Logs to console only (not Sentry)
- **Location:** Manually wrapped around small components

## Usage Examples

### Route Level (Automatic)

Route error boundaries are configured in `App.tsx` via the `errorElement` prop:

```typescript
import { RouteErrorBoundary } from './components/error-boundaries';

<Route path="/plans" errorElement={<RouteErrorBoundary />}>
  <Route index element={<PlansPage />} />
  <Route path=":id" element={<PlanDetailPage />} />
</Route>
```

### Section Level

Wrap page sections that may fail independently:

```typescript
import { SectionErrorBoundary } from './components/error-boundaries';

function PlanDetailPage() {
  return (
    <div>
      <SectionErrorBoundary sectionName="Plan Header">
        <PlanHeader />
      </SectionErrorBoundary>

      <SectionErrorBoundary sectionName="Work Items List">
        <WorkItemsList />
      </SectionErrorBoundary>

      <SectionErrorBoundary sectionName="Dependency Graph">
        <DependencyGraph />
      </SectionErrorBoundary>
    </div>
  );
}
```

### Widget Level

Wrap small widgets that shouldn't crash the page:

```typescript
import { WidgetErrorBoundary } from './components/error-boundaries';

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <div className="border rounded-lg p-4">
      <h3>{plan.title}</h3>

      <WidgetErrorBoundary widgetName="Status Badge">
        <StatusBadge status={plan.status} />
      </WidgetErrorBoundary>

      <WidgetErrorBoundary widgetName="Progress Indicator">
        <ProgressIndicator completed={plan.completed} total={plan.total} />
      </WidgetErrorBoundary>
    </div>
  );
}
```

### Custom Fallback UI

Provide custom fallback UI when the default isn't appropriate:

```typescript
<SectionErrorBoundary
  sectionName="Line Chart"
  fallback={
    <div className="border rounded p-4 bg-gray-50">
      <p className="text-gray-600">Chart unavailable</p>
      <button onClick={() => window.location.reload()}>Reload</button>
    </div>
  }
>
  <LineChart data={data} />
</SectionErrorBoundary>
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

- **Root errors:** Reported with full React component stack
- **Route errors:** Reported with route context
- **Section errors:** Reported with section name tag
- **Widget errors:** NOT reported (too noisy)

### Development Logging

In development mode (`VITE_DEBUG_MODE=true`):
- All errors logged to console with boundary level prefix
- Error details shown in fallback UI
- Stack traces visible in expandable `<details>` sections

### Production Behavior

In production mode:
- Errors reported to Sentry
- User-friendly error messages (no stack traces)
- Reload/retry options provided
- Debug details hidden

## Error Boundary Limitations

### Cannot Catch

Error boundaries **cannot** catch:
- **Event handlers** - Use try/catch blocks
- **Async code** - Use try/catch or error states
- **Server-side rendering** - Not applicable to this app
- **Errors in error boundary itself** - Will bubble to parent boundary

```typescript
// ❌ Error boundary won't catch this
function MyComponent() {
  const handleClick = () => {
    throw new Error('Click error'); // Not caught!
  };

  return <button onClick={handleClick}>Click</button>;
}

// ✅ Use try/catch for event handlers
function MyComponent() {
  const handleClick = () => {
    try {
      // Code that may throw
    } catch (error) {
      // Handle error
      console.error(error);
    }
  };

  return <button onClick={handleClick}>Click</button>;
}
```

### Can Catch

Error boundaries **can** catch:
- **Rendering errors** - Errors during component render
- **Lifecycle method errors** - Errors in class component lifecycle methods
- **Constructor errors** - Errors in child component constructors

## React Query Error Handling

React Query handles API errors differently from rendering errors:

```typescript
const { data, error, isError } = usePlans();

if (isError) {
  // This is NOT caught by error boundaries
  // Handle with conditional rendering
  return (
    <div className="text-red-600 p-4">
      <p>Failed to load plans: {error.message}</p>
      <button onClick={() => queryClient.invalidateQueries({ queryKey: ['plans'] })}>
        Retry
      </button>
    </div>
  );
}
```

**Key Difference:**
- **Error boundaries** catch **rendering errors**
- **React Query** handles **data fetching errors** via error state

Use both:
- Error boundaries for unexpected rendering crashes
- React Query error state for expected API failures

## Best Practices

### 1. Use the Right Level

**Don't:**
- Wrap entire app in `SectionErrorBoundary` (use `RootErrorBoundary`)
- Wrap small widgets in `RootErrorBoundary` (use `WidgetErrorBoundary`)
- Wrap every single component (causes over-engineering)

**Do:**
- Use `RootErrorBoundary` at app level (automatic in `main.tsx`)
- Use `RouteErrorBoundary` for route-level errors (automatic via `errorElement`)
- Use `SectionErrorBoundary` for independent page sections
- Use `WidgetErrorBoundary` for small, non-critical widgets

### 2. Provide Context

Always set `sectionName` or `widgetName` props:

```typescript
// ✅ Good - helps with debugging
<SectionErrorBoundary sectionName="Kanban Board">
  <KanbanBoard />
</SectionErrorBoundary>

// ❌ Bad - generic error messages
<SectionErrorBoundary>
  <KanbanBoard />
</SectionErrorBoundary>
```

### 3. Don't Overuse

Error boundaries are for **unexpected errors**, not for:
- Expected API errors (use React Query error state)
- Form validation errors (use form state)
- 404 responses (use route error handling)
- User input errors (use validation feedback)

### 4. Test Error Boundaries

Write tests to ensure error boundaries work:

```typescript
function ThrowError() {
  throw new Error('Test error');
}

it('renders fallback when error occurs', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});

  render(
    <SectionErrorBoundary sectionName="Test">
      <ThrowError />
    </SectionErrorBoundary>
  );

  expect(screen.getByText(/Test Error/i)).toBeInTheDocument();
});
```

### 5. Recovery Actions

Provide clear recovery actions in fallback UI:
- **Reload Page** - For temporary errors
- **Try Again** - For retryable operations
- **Go Home** - For navigation away from broken page

## Error Flow Diagram

```
Component throws error
        |
        v
Widget Error Boundary? --> Yes --> Show inline widget error
        |
        No
        v
Section Error Boundary? --> Yes --> Show section error (rest of page works)
        |
        No
        v
Route Error Boundary? --> Yes --> Show page error (app layout remains)
        |
        No
        v
Root Error Boundary --> Show full-page error (last resort)
```

## Debugging Tips

### Enable Debug Mode

Set `VITE_DEBUG_MODE=true` in `.env.development`:

```bash
VITE_DEBUG_MODE=true
```

This enables:
- Console error logging with boundary level prefix
- Error details in fallback UI
- Stack traces in expandable sections

### Check Sentry Dashboard

If errors are reported to Sentry:
1. Open Sentry dashboard
2. Check "Issues" tab
3. Filter by environment (development/staging/production)
4. Look for tags: `section`, `route`
5. Review component stack and error details

### Test Error Boundaries Locally

Create a test component that throws an error:

```typescript
function TestError() {
  throw new Error('Test error boundary');
}

// Wrap in different boundary levels to test
<SectionErrorBoundary sectionName="Test">
  <TestError />
</SectionErrorBoundary>
```

## Migration from react-error-boundary

If migrating from `react-error-boundary` library:

**Before (react-error-boundary):**
```typescript
import { ErrorBoundary } from 'react-error-boundary';

<ErrorBoundary fallback={<ErrorFallback />}>
  <MyComponent />
</ErrorBoundary>
```

**After (custom boundaries):**
```typescript
import { SectionErrorBoundary } from './components/error-boundaries';

<SectionErrorBoundary sectionName="My Section">
  <MyComponent />
</SectionErrorBoundary>
```

**Benefits of custom boundaries:**
- Hierarchical levels (Root, Route, Section, Widget)
- Automatic Sentry integration
- Consistent fallback UI
- Section/widget name tagging

## References

- [React Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
- [Sentry React SDK](https://docs.sentry.io/platforms/javascript/guides/react/)
- [React Query Error Handling](https://tanstack.com/query/latest/docs/framework/react/guides/queries#error-handling)
