# Accessibility Guide

This document outlines the accessibility features and best practices implemented in the Planning UI frontend application.

## Overview

The Planning UI is designed to meet **WCAG 2.1 Level AA** standards and follows modern accessibility best practices:

- ✅ Keyboard navigation support
- ✅ Screen reader compatibility
- ✅ Focus management
- ✅ ARIA attributes
- ✅ Semantic HTML
- ✅ Color contrast compliance
- ✅ Responsive and touch-friendly

## Keyboard Navigation

### Global Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + K` | Open search |
| `Escape` | Close modals/clear search |
| `Tab` | Move to next focusable element |
| `Shift + Tab` | Move to previous focusable element |
| `Enter` | Activate focused button/link |
| `Space` | Activate focused button |
| `↑` / `↓` | Navigate lists (context-specific) |

### Navigation

- **Tab Order**: All interactive elements are reachable via keyboard
- **Skip Link**: Press `Tab` on page load to reveal "Skip to main content" link
- **Focus Indicators**: All focusable elements have visible focus rings (blue outline)
- **Modal Focus Trap**: When a modal opens, focus is trapped within the modal

## Screen Reader Support

### Announcements

Dynamic content changes are announced to screen readers using ARIA live regions:

```typescript
import { announceSuccess, announceError, announceStatus } from './utils/a11y/announcements';

// Success message (polite)
announceSuccess('Plan saved successfully');

// Error message (assertive - interrupts)
announceError('Unable to save plan');

// Status update (polite)
announceStatus('Loading plans...');
```

### ARIA Labels

All icon buttons and interactive elements without visible text have `aria-label`:

```tsx
<button aria-label="Delete plan" onClick={handleDelete}>
  <TrashIcon />
</button>
```

### Semantic HTML

- `<main>` for primary content
- `<nav>` for navigation
- `<header>` for page headers
- `<article>` for plan/epic/work item cards
- `<section>` for grouped content
- Proper heading hierarchy (`h1` → `h2` → `h3`)

## Focus Management

### Modal Focus Trap

The `useFocusTrap` hook ensures keyboard users can't accidentally navigate outside modals:

```tsx
import { useFocusTrap } from './hooks/useFocusTrap';

function Modal({ isOpen, onClose }) {
  const containerRef = useFocusTrap<HTMLDivElement>(isOpen);

  return (
    <div ref={containerRef}>
      {/* Modal content */}
    </div>
  );
}
```

### Focus Restoration

When closing modals, focus returns to the element that triggered the modal.

## Color Contrast

All text and interactive elements meet WCAG AA contrast ratios:

- **Normal text**: 4.5:1 minimum
- **Large text** (18pt+ or 14pt+ bold): 3:1 minimum
- **UI components**: 3:1 minimum

Colors tested with [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/).

## Forms

### Labels

All form inputs have associated labels:

```tsx
<label htmlFor="plan-title">Plan Title</label>
<input id="plan-title" type="text" required />
```

### Required Fields

Required fields are indicated both visually and programmatically:

```tsx
<label htmlFor="title">
  Title <span className="text-red-600">*</span>
</label>
<input id="title" type="text" required aria-required="true" />
```

### Error Messages

Errors are announced to screen readers:

```tsx
<input
  id="title"
  aria-invalid={hasError}
  aria-describedby={hasError ? "title-error" : undefined}
/>
{hasError && (
  <div id="title-error" role="alert">
    Title is required
  </div>
)}
```

## Testing

### Manual Testing

#### Keyboard Navigation
1. Navigate site using only keyboard (no mouse)
2. Verify all interactive elements are reachable
3. Verify focus indicators are visible
4. Test modal focus trap

#### Screen Reader Testing
- **Windows**: NVDA (free)
- **macOS**: VoiceOver (built-in)
- **Linux**: Orca

1. Enable screen reader
2. Navigate through pages
3. Verify announcements are clear
4. Test form validation messages

### Automated Testing

```bash
# Run accessibility tests
pnpm test

# Lighthouse accessibility audit
pnpm lighthouse

# Expected score: > 90
```

### Browser Extensions

- [axe DevTools](https://www.deque.com/axe/devtools/) - Automated accessibility testing
- [WAVE](https://wave.webaim.org/) - Visual accessibility evaluation
- [Lighthouse](https://developers.google.com/web/tools/lighthouse) - Built into Chrome DevTools

## Component-Specific Guidelines

### Buttons

```tsx
// ✅ Good: Explicit type, clear label
<button type="button" onClick={handleClick}>
  Save Plan
</button>

// ✅ Good: Icon button with aria-label
<button type="button" aria-label="Delete plan" onClick={handleDelete}>
  <TrashIcon />
</button>

// ❌ Bad: No type, no accessible name
<button onClick={handleClick}>
  <Icon />
</button>
```

### Links vs Buttons

```tsx
// ✅ Good: Navigation uses <Link>
<Link to="/plans/123">View Plan</Link>

// ✅ Good: Actions use <button>
<button type="button" onClick={handleSave}>Save</button>

// ❌ Bad: Don't use links for actions
<a href="#" onClick={handleSave}>Save</a>

// ❌ Bad: Don't use buttons for navigation
<button onClick={() => navigate('/plans')}>View Plans</button>
```

### Lists

```tsx
// ✅ Good: Semantic list markup
<ul>
  {plans.map(plan => (
    <li key={plan.id}>
      <PlanCard plan={plan} />
    </li>
  ))}
</ul>

// ❌ Bad: Divs instead of list elements
<div>
  {plans.map(plan => (
    <div key={plan.id}>
      <PlanCard plan={plan} />
    </div>
  ))}
</div>
```

### Modals

```tsx
// ✅ Good: Using Headless UI with built-in accessibility
import { Dialog } from '@headlessui/react';

<Dialog open={isOpen} onClose={onClose}>
  <Dialog.Panel>
    <Dialog.Title>Create Plan</Dialog.Title>
    {/* Content */}
  </Dialog.Panel>
</Dialog>
```

## Document Titles

Page titles update dynamically for context:

```tsx
import { useDocumentTitle } from './hooks/useDocumentTitle';

function PlansPage() {
  useDocumentTitle('Execution Plans');
  // Document title becomes: "Execution Plans - Agent Studio"
}
```

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Accessibility](https://react.dev/learn/accessibility)
- [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [The A11Y Project](https://www.a11yproject.com/)
- [WebAIM](https://webaim.org/)
- [Inclusive Components](https://inclusive-components.design/)

## Common Issues & Solutions

### Issue: Focus not visible
**Solution**: Ensure focus rings are not removed. Use `:focus-visible` to show focus only for keyboard users.

### Issue: Screen reader reads too much
**Solution**: Use `aria-hidden="true"` on decorative elements (icons in buttons with text).

### Issue: Modal doesn't trap focus
**Solution**: Use `useFocusTrap` hook or Headless UI's Dialog component.

### Issue: Dynamic content not announced
**Solution**: Use ARIA live regions or the `announce()` utility.

### Issue: Poor color contrast
**Solution**: Use Tailwind's gray-600+ for text on white backgrounds.

## Reporting Issues

Found an accessibility issue? Please report it with:
1. Page/component affected
2. Screen reader/browser used (if applicable)
3. Expected vs actual behavior
4. Steps to reproduce

File issues at: [GitHub Issues](https://github.com/your-repo/issues)
