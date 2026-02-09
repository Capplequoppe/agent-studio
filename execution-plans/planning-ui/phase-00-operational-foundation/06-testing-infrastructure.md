# Task 0.6: Testing Infrastructure Setup

## Status
✅ **Complete** (2026-02-09)

## Description

Establish comprehensive automated testing infrastructure covering unit tests, integration tests, and end-to-end (E2E) tests. This addresses **Critical Finding C-11** (No Automated Testing Strategy) and provides the foundation for confident refactoring and feature development.

Testing infrastructure includes:
- **Unit Tests:** Vitest + React Testing Library for component and utility testing
- **Integration Tests:** Testing user workflows with mocked API calls
- **E2E Tests:** Playwright for critical path testing in real browsers
- **Coverage Reporting:** Enforce minimum coverage thresholds
- **CI Integration:** All tests run on every commit

## Acceptance Criteria

- [x] Vitest configured for unit and integration tests
- [x] React Testing Library configured for component testing
- [x] Playwright configured for E2E tests
- [x] Test scripts added to `package.json` (test, test:watch, test:ui, test:coverage, test:e2e, test:e2e:ui)
- [x] Coverage reporting configured with thresholds (60% coverage minimum)
- [x] CI pipeline runs all tests (unit, integration, E2E) on every commit
- [x] Test utilities created (renderWithProviders, mock factories)
- [x] Example tests written (SessionStatusBadge unit test, navigation E2E test)
- [x] Browser API mocks added (IntersectionObserver, ResizeObserver, matchMedia)
- [x] Coverage reports uploaded to Codecov in CI

## Implementation Steps

### 1. Install Testing Dependencies

```bash
cd frontend
pnpm add -D vitest @vitest/ui @vitest/coverage-v8
pnpm add -D @testing-library/react @testing-library/jest-dom @testing-library/user-event
pnpm add -D @playwright/test
pnpm add -D happy-dom  # Lightweight DOM for Vitest
```

### 2. Configure Vitest

Create `frontend/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: './src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'src/test/',
        '**/*.test.{ts,tsx}',
        '**/*.config.{ts,js}',
        '**/types.ts',
        'src/main.tsx',
      ],
      thresholds: {
        lines: 60,
        functions: 60,
        branches: 60,
        statements: 60,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

### 3. Create Test Setup File

Create `frontend/src/test/setup.ts`:

```typescript
import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock IntersectionObserver (not available in jsdom)
global.IntersectionObserver = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
  root: null,
  rootMargin: '',
  thresholds: [],
  takeRecords: vi.fn(() => []),
})) as unknown as typeof IntersectionObserver;

// Mock ResizeObserver (not available in jsdom)
global.ResizeObserver = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
})) as unknown as typeof ResizeObserver;

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
```

### 4. Create Test Utilities

Create `frontend/src/test/utils.tsx`:

```typescript
import { render, type RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import type { ReactElement, ReactNode } from 'react';

/**
 * Custom render with providers
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>{children}</BrowserRouter>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}

/**
 * Mock factories for domain entities
 */
export const mockPlan = (overrides = {}) => ({
  id: '1',
  title: 'Test Plan',
  description: 'Test Description',
  status: 'active',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockEpic = (overrides = {}) => ({
  id: '1',
  planId: '1',
  title: 'Test Epic',
  description: 'Test Epic Description',
  order: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockWorkItem = (overrides = {}) => ({
  id: '1',
  planId: '1',
  epicId: '1',
  title: 'Test Work Item',
  status: 'ready',
  priority: 'medium',
  body: 'Test body',
  acceptanceCriteria: ['Criterion 1'],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

// Re-export testing library utilities
export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
```

### 5. Write Example Unit Test

Create `frontend/src/components/planning/PlanCard.test.tsx`:

```typescript
import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders, mockPlan } from '@/test/utils';
import { PlanCard } from './PlanCard';

describe('PlanCard', () => {
  it('renders plan title and description', () => {
    const plan = mockPlan({
      title: 'My Test Plan',
      description: 'This is a test plan',
    });

    renderWithProviders(<PlanCard plan={plan} />);

    expect(screen.getByText('My Test Plan')).toBeInTheDocument();
    expect(screen.getByText('This is a test plan')).toBeInTheDocument();
  });

  it('displays plan status badge', () => {
    const plan = mockPlan({ status: 'active' });

    renderWithProviders(<PlanCard plan={plan} />);

    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('navigates to plan detail on click', async () => {
    const plan = mockPlan({ id: '123' });
    const { user } = renderWithProviders(<PlanCard plan={plan} />);

    const card = screen.getByRole('article');
    await user.click(card);

    // Verify navigation (using react-router mock or checking URL)
    expect(window.location.pathname).toBe('/plans/123');
  });
});
```

### 6. Write Example Integration Test

Create `frontend/src/pages/planning/PlansPage.test.tsx`:

```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, mockPlan, userEvent } from '@/test/utils';
import { PlansPage } from './PlansPage';
import { planningClient } from '@/api/planning-client';

vi.mock('@/api/planning-client');

describe('PlansPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays list of plans', async () => {
    const plans = [
      mockPlan({ id: '1', title: 'Plan 1' }),
      mockPlan({ id: '2', title: 'Plan 2' }),
    ];

    vi.spyOn(planningClient, 'get').mockResolvedValue({ data: plans });

    renderWithProviders(<PlansPage />);

    await waitFor(() => {
      expect(screen.getByText('Plan 1')).toBeInTheDocument();
      expect(screen.getByText('Plan 2')).toBeInTheDocument();
    });
  });

  it('creates new plan', async () => {
    const newPlan = mockPlan({ id: '3', title: 'New Plan' });

    vi.spyOn(planningClient, 'get').mockResolvedValue({ data: [] });
    vi.spyOn(planningClient, 'post').mockResolvedValue({ data: newPlan });

    const { user } = renderWithProviders(<PlansPage />);

    // Click "Create Plan" button
    await user.click(screen.getByText('Create Plan'));

    // Fill form
    await user.type(screen.getByLabelText('Title'), 'New Plan');
    await user.type(screen.getByLabelText('Description'), 'New Description');
    await user.click(screen.getByText('Save'));

    // Verify API call
    await waitFor(() => {
      expect(planningClient.post).toHaveBeenCalledWith('/plans', {
        title: 'New Plan',
        description: 'New Description',
      });
    });

    // Verify optimistic update
    expect(screen.getByText('New Plan')).toBeInTheDocument();
  });
});
```

### 7. Configure Playwright for E2E Tests

Initialize Playwright:

```bash
cd frontend
pnpm exec playwright install
```

Create `frontend/playwright.config.ts`:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

### 8. Write Example E2E Test

Create `frontend/e2e/plan-workflow.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('create plan and add work item', async ({ page }) => {
  await page.goto('/plans');

  // Create new plan
  await page.click('text=Create Plan');
  await page.fill('input[name="title"]', 'E2E Test Plan');
  await page.fill('textarea[name="description"]', 'Created via E2E test');
  await page.click('button:has-text("Save")');

  // Verify plan appears in list
  await expect(page.locator('text=E2E Test Plan')).toBeVisible();

  // Navigate to plan detail
  await page.click('text=E2E Test Plan');

  // Add epic
  await page.click('text=Add Epic');
  await page.fill('input[name="title"]', 'Test Epic');
  await page.click('button:has-text("Save")');

  // Add work item
  await page.click('text=Add Work Item');
  await page.fill('input[name="title"]', 'Test Work Item');
  await page.selectOption('select[name="epic"]', { label: 'Test Epic' });
  await page.click('button:has-text("Save")');

  // Verify work item appears
  await expect(page.locator('text=Test Work Item')).toBeVisible();

  // Change work item status
  await page.click('text=Test Work Item');
  await page.click('button:has-text("Start Work")');
  await expect(page.locator('text=In Progress')).toBeVisible();
});
```

### 9. Add Test Scripts to package.json

Update `frontend/package.json`:

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest run --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

### 10. Integrate Tests into CI Pipeline

Update `.github/workflows/frontend-ci.yml`:

```yaml
  quality-checks:
    # ... existing steps ...

    - name: Unit & Integration tests
      working-directory: ./frontend
      run: pnpm test:coverage

    - name: Upload coverage to Codecov
      uses: codecov/codecov-action@v3
      with:
        files: ./frontend/coverage/lcov.info
        flags: frontend
        fail_ci_if_error: true

  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: quality-checks

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup pnpm
        uses: pnpm/action-setup@v2

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'pnpm'

      - name: Install dependencies
        working-directory: ./frontend
        run: pnpm install --frozen-lockfile

      - name: Install Playwright browsers
        working-directory: ./frontend
        run: pnpm exec playwright install --with-deps

      - name: Run E2E tests
        working-directory: ./frontend
        run: pnpm test:e2e

      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: frontend/playwright-report/
```

### 11. Add Coverage Badge to README

Add to `execution-plans/planning-ui/README.md`:

```markdown
[![Coverage](https://codecov.io/gh/{org}/{repo}/branch/main/graph/badge.svg)](https://codecov.io/gh/{org}/{repo})
```

## Additional Notes

### Test Pyramid Strategy

- **70% Unit Tests:** Fast, isolated tests for components and utilities
- **20% Integration Tests:** Test user workflows with mocked API
- **10% E2E Tests:** Test critical paths in real browsers

### Coverage Thresholds

- **Logic Code (utils, hooks):** 80% coverage (high value, easy to test)
- **UI Components:** 60% coverage (lower value, harder to test)
- **Critical Paths:** 100% E2E coverage (plan creation, work item status changes)

### Testing Best Practices

- **Test Behavior, Not Implementation:** Don't test internal component state
- **Use User-Centric Queries:** Prefer `getByRole`, `getByLabelText` over `getByTestId`
- **Avoid Flaky Tests:** Use `waitFor` for async operations, avoid hardcoded timeouts
- **Fast Tests:** Unit tests should run in <10ms, integration tests in <100ms

### Alternative Testing Tools

- **Unit Testing:** Jest (heavier than Vitest), Mocha + Chai
- **E2E Testing:** Cypress (simpler API but slower), Selenium
- **Coverage:** Istanbul, c8

## Test Cases

### Unit Test Suite Passes
1. Run `pnpm test` in frontend
2. Verify all tests pass
3. Verify coverage report generated in `coverage/`

### Integration Test Workflow
1. Run `pnpm test:watch`
2. Edit `PlansPage.tsx`
3. Verify tests re-run automatically
4. Verify tests fail if component breaks

### E2E Test Runs in Browser
1. Run `pnpm test:e2e`
2. Verify Playwright opens browser
3. Verify test executes plan creation workflow
4. Verify test passes and browser closes

### Coverage Threshold Enforced
1. Delete tests to reduce coverage below 60%
2. Run `pnpm test:coverage`
3. Verify Vitest fails with coverage error
4. Verify CI pipeline fails

### CI Runs All Tests
1. Push commit to GitHub
2. Verify CI runs quality-checks job with unit/integration tests
3. Verify CI runs e2e-tests job with Playwright
4. Verify coverage uploaded to Codecov

## How It Contributes to the Overall Execution Plan

This task establishes **test automation discipline** that enables:
- **Confident Refactoring:** Change code without fear of breaking functionality
- **Fast Feedback:** Developers know within seconds if changes break tests
- **Regression Prevention:** Tests catch bugs before they reach production
- **Documentation:** Tests serve as executable documentation of how components work

**Unblocks:**
- All implementation phases (developers need tests for confident development)
- Phase 10: Polish & Mobile (refactoring requires comprehensive test coverage)
- Production launch (cannot deploy without automated tests)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Testing at All Layers:** Unit tests for domain logic, integration tests for workflows, E2E tests for user journeys
- **Test Independence:** Tests don't depend on external services (use mocks)

### SOLID Principles
- **Single Responsibility Principle:** Each test has one assertion about one behavior
- **Dependency Inversion Principle:** Tests depend on interfaces (mock API client), not concrete implementations

### Clean Code
- **Tests as Documentation:** Test names describe expected behavior
- **Red-Green-Refactor:** Write failing test, make it pass, refactor
- **Fast Feedback:** Unit tests run in milliseconds, giving instant feedback
