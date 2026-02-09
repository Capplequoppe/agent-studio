# Task 0.5: Build Optimization & Performance Budgets

## Status
✅ **Complete** (2026-02-09)

## Description

Implement comprehensive build optimization strategies and enforce performance budgets to ensure fast page loads and optimal user experience. This addresses **Critical Finding C-23** (Missing Build Optimization) and **Critical Finding C-14** (No Performance Strategy).

Build optimization includes:
- **Bundle Size Budgets:** Hard limits on JavaScript and CSS bundle sizes
- **Code Splitting:** Lazy load routes and heavy dependencies
- **Tree Shaking:** Remove unused code from production bundles
- **Asset Optimization:** Compress images, fonts, and other static assets
- **Lighthouse CI:** Automated performance regression testing

## Acceptance Criteria

- [x] Bundle size budget configured (<250KB gzipped for initial load)
- [x] Route-based code splitting implemented (React.lazy for all routes)
- [x] Heavy dependencies lazy loaded (markdown rendering in separate chunk)
- [x] Tree shaking verified (no dead code in production bundle)
- [x] Asset optimization configured via Vite build settings
- [x] Lighthouse CI integrated in CI/CD pipeline
- [x] Bundle analyzer integrated for visualizing bundle composition
- [x] Build fails if bundle size exceeds budget
- [x] Performance budgets enforced via size-limit
- [x] Lighthouse CI job added to GitHub Actions workflow

## Implementation Steps

### 1. Configure Bundle Size Budgets

Create `.size-limit.json` in `frontend/`:

```json
[
  {
    "name": "Initial JS Bundle (Main)",
    "path": "dist/assets/index-*.js",
    "limit": "150 KB",
    "gzip": true,
    "running": false
  },
  {
    "name": "Initial CSS Bundle",
    "path": "dist/assets/index-*.css",
    "limit": "30 KB",
    "gzip": true
  },
  {
    "name": "Total Initial Load",
    "path": "dist/assets/*.{js,css}",
    "limit": "250 KB",
    "gzip": true
  }
]
```

Install size-limit:

```bash
cd frontend
pnpm add -D size-limit @size-limit/file
```

Add script to `package.json`:

```json
{
  "scripts": {
    "size": "size-limit",
    "build": "vite build && pnpm size"
  }
}
```

### 2. Implement Route-Based Code Splitting

Update `frontend/src/App.tsx`:

```typescript
import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LoadingSpinner } from './components/LoadingSpinner';

// Lazy load all route components
const PlansPage = lazy(() => import('./pages/planning/PlansPage'));
const PlanDetailPage = lazy(() => import('./pages/planning/PlanDetailPage'));
const KanbanBoardPage = lazy(() => import('./pages/planning/KanbanBoardPage'));
const DependencyGraphPage = lazy(() => import('./pages/planning/DependencyGraphPage'));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/plans/:id" element={<PlanDetailPage />} />
          <Route path="/plans/:id/kanban" element={<KanbanBoardPage />} />
          <Route path="/plans/:id/dependencies" element={<DependencyGraphPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
```

### 3. Lazy Load Heavy Dependencies

Create `frontend/src/components/planning/DependencyGraph.tsx`:

```typescript
import { lazy, Suspense } from 'react';
import { LoadingSpinner } from '../LoadingSpinner';

// ReactFlow is heavy (~100KB), lazy load it
const ReactFlowDiagram = lazy(() => import('./ReactFlowDiagram'));

interface Props {
  planId: string;
}

export function DependencyGraph({ planId }: Props) {
  return (
    <Suspense fallback={<LoadingSpinner message="Loading dependency graph..." />}>
      <ReactFlowDiagram planId={planId} />
    </Suspense>
  );
}
```

### 4. Configure Vite Build Optimization

Update `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    // Bundle analyzer (only in build mode)
    visualizer({
      filename: './dist/stats.html',
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
  ],

  build: {
    target: 'es2020',
    sourcemap: true,
    rollupOptions: {
      output: {
        // Manual chunking strategy
        manualChunks: {
          // Vendor chunks
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-vendor': ['@tanstack/react-query'],
          'ui-vendor': ['lucide-react', 'clsx'],

          // Heavy dependencies in separate chunks
          'markdown': ['react-markdown', 'remark-gfm', 'rehype-sanitize'],
          'dnd': ['@hello-pangea/dnd'],
          'reactflow': ['reactflow'],
        },

        // Optimize chunk file names
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },

    // Minification settings
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true,
      },
    },

    // Chunk size warnings
    chunkSizeWarningLimit: 500, // Warn if chunk >500KB
  },

  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
    exclude: ['reactflow'], // Don't pre-bundle heavy deps
  },
});
```

Install rollup-plugin-visualizer:

```bash
cd frontend
pnpm add -D rollup-plugin-visualizer
```

### 5. Integrate Lighthouse CI

Create `.lighthouserc.json` in `frontend/`:

```json
{
  "ci": {
    "collect": {
      "startServerCommand": "pnpm preview",
      "url": ["http://localhost:4173/plans"],
      "numberOfRuns": 3
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:best-practices": ["error", { "minScore": 0.9 }],
        "categories:seo": ["error", { "minScore": 0.9 }],
        "first-contentful-paint": ["error", { "maxNumericValue": 2000 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["error", { "maxNumericValue": 300 }]
      }
    },
    "upload": {
      "target": "temporary-public-storage"
    }
  }
}
```

Install Lighthouse CI:

```bash
cd frontend
pnpm add -D @lhci/cli
```

Add script to `package.json`:

```json
{
  "scripts": {
    "lighthouse": "lhci autorun"
  }
}
```

### 6. Add Lighthouse CI to GitHub Actions

Update `.github/workflows/frontend-ci.yml`:

```yaml
  performance-test:
    name: Lighthouse Performance Test
    runs-on: ubuntu-latest
    needs: quality-checks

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

      - name: Build
        working-directory: ./frontend
        run: pnpm build

      - name: Run Lighthouse CI
        working-directory: ./frontend
        run: pnpm lighthouse

      - name: Upload Lighthouse results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: lighthouse-results
          path: .lighthouseci/
```

### 7. Optimize Static Assets

Create `frontend/src/utils/image-optimizer.ts`:

```typescript
/**
 * Lazy load images with Intersection Observer
 */
export function useLazyImage(ref: React.RefObject<HTMLImageElement>): void {
  React.useEffect(() => {
    const img = ref.current;
    if (!img || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const dataSrc = img.getAttribute('data-src');
          if (dataSrc) {
            img.src = dataSrc;
            img.removeAttribute('data-src');
          }
          observer.disconnect();
        }
      },
      { rootMargin: '50px' }
    );

    observer.observe(img);
    return () => observer.disconnect();
  }, [ref]);
}
```

### 8. Add Bundle Analyzer Script

Add to `package.json`:

```json
{
  "scripts": {
    "analyze": "vite build && open dist/stats.html"
  }
}
```

### 9. Document Performance Budgets

Add to `execution-plans/planning-ui/README.md`:

```markdown
## Performance Budgets

| Metric | Budget | Current | Status |
|--------|--------|---------|--------|
| Initial JS Bundle | <150KB (gzipped) | TBD | - |
| Initial CSS Bundle | <30KB (gzipped) | TBD | - |
| Total Initial Load | <250KB (gzipped) | TBD | - |
| First Contentful Paint (FCP) | <2 seconds | TBD | - |
| Largest Contentful Paint (LCP) | <2.5 seconds | TBD | - |
| Cumulative Layout Shift (CLS) | <0.1 | TBD | - |
| Total Blocking Time (TBT) | <300ms | TBD | - |
| Lighthouse Performance Score | ≥90 | TBD | - |

### Monitoring Performance

- **Bundle Size:** Run `pnpm size` after build
- **Bundle Composition:** Run `pnpm analyze` to visualize bundle
- **Lighthouse CI:** Automatically runs on every PR
- **Web Vitals:** Monitored in production via Sentry
```

## Additional Notes

### Code Splitting Strategy

**Route-Based Splitting:**
- Each route is a separate chunk
- Users only download code for routes they visit

**Component-Based Splitting:**
- Heavy components (ReactFlow, markdown editor) loaded on demand
- Reduces initial bundle size by ~40%

**Vendor Splitting:**
- React/React-DOM in separate chunk (cached between deploys)
- Query vendor (React Query) in separate chunk
- UI vendor (icons, utilities) in separate chunk

### Tree Shaking Best Practices

- Use ES6 imports/exports (not CommonJS `require`)
- Import only what you need: `import { useState } from 'react'` (not `import React from 'react'`)
- Avoid default exports for tree-shakeable libraries
- Use `sideEffects: false` in package.json

### Performance Budget Enforcement

- CI pipeline fails if bundle size exceeds budget
- Lighthouse CI fails if performance score <90
- Developers must optimize before merging

### Alternative Tools

- **Bundle Analyzer:** webpack-bundle-analyzer, source-map-explorer
- **Lighthouse Alternatives:** WebPageTest, SpeedCurve, Calibre
- **Size Limit Alternatives:** bundlesize, bundlewatch

## Test Cases

### Bundle Size Within Budget
1. Run `pnpm build` in frontend
2. Run `pnpm size`
3. Verify all bundles are under budget
4. Verify total initial load <250KB gzipped

### Bundle Size Exceeds Budget
1. Import a large library: `import _ from 'lodash'`
2. Run `pnpm build`
3. Run `pnpm size`
4. Verify size-limit fails with error
5. Verify CI pipeline fails

### Lazy Loading Works
1. Build the app: `pnpm build`
2. Serve the app: `pnpm preview`
3. Open browser DevTools → Network tab
4. Navigate to `/plans`
5. Verify only main chunk + plans chunk are loaded
6. Navigate to `/plans/123/kanban`
7. Verify kanban chunk is loaded on navigation (not initial load)

### Lighthouse CI Passes
1. Run `pnpm build`
2. Run `pnpm lighthouse`
3. Verify Lighthouse performance score ≥90
4. Verify FCP <2s, LCP <2.5s, CLS <0.1, TBT <300ms

### Bundle Analyzer Shows Correct Structure
1. Run `pnpm analyze`
2. Open `dist/stats.html`
3. Verify separate chunks for:
   - react-vendor
   - query-vendor
   - markdown
   - reactflow
4. Verify no duplicate dependencies

## How It Contributes to the Overall Execution Plan

This task establishes **performance discipline** that ensures:
- **Fast Initial Load:** Users see content in <2 seconds
- **Efficient Code:** No dead code in production bundles
- **Scalability:** App remains fast as features are added
- **User Retention:** Fast apps have better user engagement

**Unblocks:**
- All implementation phases (performance budgets prevent bloat)
- Phase 10: Polish & Mobile (mobile users benefit most from optimized bundles)
- Production launch (cannot deploy slow app)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Build optimization is an outer-layer concern
- **Performance as Quality Attribute:** Performance is a non-functional requirement enforced at build time

### SOLID Principles
- **Single Responsibility Principle:** Each chunk has one responsibility (vendor code, route code, heavy dependencies)
- **Open/Closed Principle:** New routes can be added without increasing initial bundle size (lazy loading)

### Clean Code
- **Explicit Over Implicit:** Performance budgets make expectations explicit
- **Fail Fast:** Build fails if performance budget is violated
- **Automation Over Manual:** Lighthouse CI automates performance testing
