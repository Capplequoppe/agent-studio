# Task 1.4: Routing Structure with 404 Handling & Error Boundaries

## Status
Not Started

## Description

Set up React Router routes for the Planning section with nested routes, 404 handling with catch-all routes, and error boundaries per route. This addresses **Major Finding M-11** (missing 404 handling) by providing graceful error states for invalid routes and crashed components.

The routing structure implements:
- **Hierarchical Routes:** Nested routes for plan details (epics, work items, kanban, etc.)
- **404 Handling:** Catch-all route for invalid URLs
- **Error Boundaries:** Per-route error boundaries to prevent full app crashes
- **Route Parameters:** Validated UUID parameters for plan/epic/work item IDs
- **Navigation:** Integrated with layout navigation menu

## Acceptance Criteria

- [ ] Update `frontend/src/App.tsx` with Planning routes
- [ ] Define routes:
  - `/plans` - Plans list page
  - `/plans/:id` - Plan detail page (with nested tabs)
  - `/plans/:id/epics` - Epics view (default tab)
  - `/plans/:id/work-items` - Work items list view
  - `/plans/:id/kanban` - Kanban board view
  - `/plans/:id/dependencies` - Dependency graph view
  - `/plans/:id/sync` - Sync settings view
  - `*` - 404 Not Found page (catch-all)
- [ ] Use nested routes with `<Outlet />` for plan detail tabs
- [ ] Add route parameter validation (UUID format) with helpful error messages
- [ ] Configure 404 handling with catch-all route
- [ ] Add error boundary per route (catch React errors during rendering)
- [ ] Create 404 page component with "Go Home" link
- [ ] Create ErrorFallback component for error boundaries
- [ ] Update navigation menu in `Layout.tsx` with Plans link
- [ ] No TypeScript errors (`pnpm typecheck`)

## Implementation Steps

### 1. Create 404 Not Found Page

Create `frontend/src/pages/NotFoundPage.tsx`:

```typescript
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h1 className="text-6xl font-bold text-gray-800">404</h1>
      <p className="text-xl text-gray-600 mt-4">Page not found</p>
      <p className="text-gray-500 mt-2">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
      >
        Go Home
      </Link>
    </div>
  );
}
```

### 2. Create Error Fallback Component

Create `frontend/src/components/ErrorFallback.tsx`:

```typescript
import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';

export function ErrorFallback() {
  const error = useRouteError();

  let errorMessage = 'An unexpected error occurred';
  let errorDetails: string | undefined;

  if (isRouteErrorResponse(error)) {
    errorMessage = error.statusText || 'Route error';
    errorDetails = error.data?.message;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="max-w-2xl w-full bg-red-50 border border-red-200 rounded-lg p-6">
        <h1 className="text-2xl font-bold text-red-800 mb-2">
          Something went wrong
        </h1>
        <p className="text-red-700 mb-4">{errorMessage}</p>

        {errorDetails && (
          <details className="mb-4">
            <summary className="cursor-pointer text-sm text-red-600">
              Error details
            </summary>
            <pre className="mt-2 p-4 bg-red-100 rounded text-xs overflow-auto">
              {errorDetails}
            </pre>
          </details>
        )}

        <div className="flex gap-4">
          <Link
            to="/"
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Go Home
          </Link>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Reload Page
          </button>
        </div>
      </div>
    </div>
  );
}
```

### 3. Create Route Parameter Validator

Create `frontend/src/utils/validation.ts`:

```typescript
/**
 * Validate UUID format
 */
export function isValidUUID(id: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

/**
 * Validate route parameter is a valid UUID
 * Throws error with helpful message if invalid
 */
export function validateUUIDParam(id: string | undefined, paramName: string): string {
  if (!id) {
    throw new Error(`${paramName} is required`);
  }

  if (!isValidUUID(id)) {
    throw new Error(
      `Invalid ${paramName}: ${id}. Expected UUID format (e.g., 123e4567-e89b-12d3-a456-426614174000)`
    );
  }

  return id;
}
```

### 4. Update App.tsx with Routes and Error Boundaries

Update `frontend/src/App.tsx`:

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from 'react-error-boundary';
import { Layout } from './components/Layout';
import { NotFoundPage } from './pages/NotFoundPage';
import { ErrorFallback } from './components/ErrorFallback';

// Lazy-loaded page components
import { lazy, Suspense } from 'react';

const PlansPage = lazy(() => import('./pages/plans/PlansPage'));
const PlanDetailPage = lazy(() => import('./pages/plans/PlanDetailPage'));
const EpicsTab = lazy(() => import('./pages/plans/EpicsTab'));
const WorkItemsTab = lazy(() => import('./pages/plans/WorkItemsTab'));
const KanbanBoardPage = lazy(() => import('./pages/plans/KanbanBoardPage'));
const DependencyGraphPage = lazy(() => import('./pages/plans/DependencyGraphPage'));
const SyncTab = lazy(() => import('./pages/plans/SyncTab'));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Plans routes with error boundary */}
          <Route
            path="plans"
            errorElement={<ErrorFallback />}
            element={
              <Suspense fallback={<div>Loading...</div>}>
                <PlansPage />
              </Suspense>
            }
          />

          <Route
            path="plans/:id"
            errorElement={<ErrorFallback />}
            element={
              <Suspense fallback={<div>Loading...</div>}>
                <PlanDetailPage />
              </Suspense>
            }
          >
            {/* Default redirect to epics tab */}
            <Route index element={<Navigate to="epics" replace />} />

            {/* Nested tabs */}
            <Route
              path="epics"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <EpicsTab />
                </Suspense>
              }
            />
            <Route
              path="work-items"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <WorkItemsTab />
                </Suspense>
              }
            />
            <Route
              path="kanban"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <KanbanBoardPage />
                </Suspense>
              }
            />
            <Route
              path="dependencies"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <DependencyGraphPage />
                </Suspense>
              }
            />
            <Route
              path="sync"
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <SyncTab />
                </Suspense>
              }
            />
          </Route>

          {/* 404 catch-all route */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

### 5. Use Route Parameter Validation in Page Components

Update `frontend/src/pages/plans/PlanDetailPage.tsx`:

```typescript
import { useParams, Outlet } from 'react-router-dom';
import { validateUUIDParam } from '../../utils/validation';
import { usePlan } from '../../api/hooks/usePlans';
import { Tabs } from '../../components/Tabs';

export default function PlanDetailPage() {
  const { id } = useParams();

  // Validate UUID parameter (throws error if invalid, caught by error boundary)
  const planId = validateUUIDParam(id, 'Plan ID');

  const { data: plan, isLoading, error } = usePlan(planId);

  if (isLoading) return <div>Loading plan...</div>;
  if (error) throw error; // Error boundary will catch this

  return (
    <div>
      <h1>{plan.title}</h1>

      {/* Tab navigation */}
      <Tabs
        tabs={[
          { label: 'Epics', path: 'epics' },
          { label: 'Work Items', path: 'work-items' },
          { label: 'Kanban', path: 'kanban' },
          { label: 'Dependencies', path: 'dependencies' },
          { label: 'Sync', path: 'sync' },
        ]}
      />

      {/* Nested route content */}
      <Outlet />
    </div>
  );
}
```

### 6. Update Navigation Menu

Update `frontend/src/components/Layout.tsx`:

```typescript
import { Link, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="bg-gray-800 text-white p-4">
        <div className="container mx-auto flex gap-6">
          <Link to="/" className="hover:text-gray-300">
            Home
          </Link>
          <Link to="/plans" className="hover:text-gray-300">
            Plans
          </Link>
        </div>
      </nav>

      <main className="flex-1 container mx-auto p-4">
        <Outlet />
      </main>
    </div>
  );
}
```

## Additional Notes

### Error Boundary vs 404 Page

- **Error Boundary:** Catches React rendering errors (e.g., invalid hook usage, null reference)
- **404 Page:** Catches invalid routes (e.g., `/invalid-route`)

Both are needed for comprehensive error handling.

### Route Parameter Validation

UUID validation prevents:
- Invalid IDs passed to API (e.g., `/plans/abc` → throws error before API call)
- Confusing error messages from backend (frontend validates first)

### Lazy Loading Benefits

- **Smaller Initial Bundle:** Only load plans pages when user navigates to `/plans`
- **Faster Initial Load:** Defer loading until needed

### Nested Routes Pattern

```
/plans/:id          → PlanDetailPage (parent)
  ├── epics         → EpicsTab (child)
  ├── work-items    → WorkItemsTab (child)
  └── kanban        → KanbanBoardPage (child)
```

Parent renders `<Outlet />`, which renders the active child route.

## Test Cases

### Navigation - Plans List
1. Navigate to `/plans`
2. Verify PlansPage renders
3. Verify no errors

### Navigation - Plan Detail
1. Navigate to `/plans/123e4567-e89b-12d3-a456-426614174000`
2. Verify PlanDetailPage renders
3. Verify redirects to `/plans/123.../epics` (default tab)

### Navigation - Invalid UUID
1. Navigate to `/plans/invalid-id`
2. Verify ErrorFallback renders with message: "Invalid Plan ID: invalid-id"
3. Verify "Go Home" link works

### 404 Handling
1. Navigate to `/invalid-route`
2. Verify NotFoundPage renders
3. Verify "Go Home" link navigates to `/`

### Error Boundary - React Error
1. Modify component to throw error (e.g., `throw new Error('Test')`)
2. Navigate to that route
3. Verify ErrorFallback renders
4. Verify "Reload Page" button works

### Browser Back/Forward
1. Navigate: `/plans` → `/plans/123/epics` → `/plans/123/work-items`
2. Click browser back button
3. Verify navigates to `/plans/123/epics`
4. Click forward button
5. Verify navigates to `/plans/123/work-items`

### Deep Linking
1. Paste `/plans/123e4567-e89b-12d3-a456-426614174000/kanban` in browser
2. Verify KanbanBoardPage renders directly
3. Verify no 404 error

## How It Contributes to the Overall Execution Plan

Routing structure defines the **navigation architecture** that:
- **Hierarchical Routes:** Mirror domain model structure (Plan → Epics → WorkItems)
- **404 Handling:** Graceful error states for invalid URLs
- **Error Boundaries:** Prevent full app crashes from component errors
- **Deep Linking:** Shareable URLs for specific views

**Unblocks:**
- Phase 2: Plans Management (plans list and detail pages)
- Phase 3: Epics Management (epics tab)
- Phase 4: Work Items Management (work items tab)
- Phase 5: Kanban Board (kanban route)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD (Domain-Driven Design)
- **Aggregate Boundaries:** Routes respect aggregates (Plan → Epics, WorkItems)
- **Ubiquitous Language:** Route names match domain terms (`/plans/:id/epics`)

### Clean Architecture
- **Presentation Layer:** Routes are outermost layer (presentation)
- **Thin Components:** Route components delegate to hooks (use cases)

### Clean Code
- **RESTful Naming:** `/plans/:id/epics` (resource-based, not action-based)
- **Consistent Patterns:** All detail routes follow `/resource/:id/subresource` pattern
- **Error Handling:** Explicit error boundaries, clear error messages

### SOLID Principles
- **SRP:** Each route renders one page/view
- **OCP:** Easy to add new routes without modifying existing ones
- **DIP:** Route components depend on hooks (abstractions), not API client directly

## References

- React Router v6: https://reactrouter.com/en/main
- Error Boundaries: https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
- Nested Routes: https://reactrouter.com/en/main/start/tutorial#nested-routes
