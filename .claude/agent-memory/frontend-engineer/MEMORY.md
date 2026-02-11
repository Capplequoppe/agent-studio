# Frontend Engineer Memory

## Task 10.2: Loading and Error States Patterns

### ProgressBar Component
- Must have `tabIndex={0}` for accessibility (Biome lint rule: useFocusableInteractive)
- Requires role="progressbar" with aria-valuenow, aria-valuemin, aria-valuemax
- Clamp values between 0-100 to prevent invalid percentages
- Optional cancel button for cancellable operations

### ErrorState Component
- Use type-specific icons (network, server, notfound, forbidden, generic)
- Spinning icon during retry (animate-spin class)
- Disable retry button during isRetrying to prevent double-clicks
- role="alert" with aria-live="polite" for screen readers

### React Router Error Boundary Testing
- Must use createMemoryRouter with errorElement prop
- ThrowError component to trigger errors: `function ThrowError({ error }: { error: Error }): never { throw error; }`
- Use waitFor() for async assertions (error boundary updates are async)
- Mock window.location.reload with type cast: `window.location = { ...originalLocation, reload: vi.fn() } as Location`
- Use assignment instead of delete operator (Biome lint): `(window as { location?: typeof window.location }).location = undefined`

### Page Error Handling Pattern
- Replace `throw error` with ErrorState component for better UX
- Use React Query's refetch() and isRefetching for retry functionality
- Remove unused error variable to satisfy TypeScript strict mode
- Wrap in container with consistent padding

### Component Testing Patterns
- Test all size variants (sm, md, lg / compact, default, full)
- Test value clamping (negative, >100)
- Test callback interactions (onRetry, onCancel)
- Test accessibility (ARIA attributes, roles, keyboard focus)
- Test disabled states (during retry/loading)

### Auto-imports by Linter
- Biome may auto-import useDocumentTitle when modifying pages
- Check git diff after format to see what changed
- Auto-imports are intentional and should be kept
