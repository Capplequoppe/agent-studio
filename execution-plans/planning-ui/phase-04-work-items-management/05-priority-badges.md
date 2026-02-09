# Task 4.5: Priority and Status Badges

## Description

Create reusable badge components for displaying work item status and priority with color coding, icons, and tooltips for visual clarity.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/StatusBadge.tsx`
- [ ] Create `frontend/src/components/planning/PriorityBadge.tsx`
- [ ] Status badge displays:
  - Status text (Draft, Ready, In Progress, etc.)
  - Color-coded background
  - Optional icon indicator
  - Tooltip with status description
- [ ] Priority badge displays:
  - Priority text (Low, Medium, High, Critical)
  - Color-coded background
  - Icon indicator (arrow, flame, etc.)
  - Tooltip with priority description
- [ ] Color scheme:
  - **Status**: Draft (gray), Ready (blue), In Progress (yellow), Completed (green), Failed (red), Blocked (orange), Cancelled (gray)
  - **Priority**: Low (gray), Medium (blue), High (orange), Critical (red)
- [ ] Badge variants: small, medium, large
- [ ] Responsive sizing on mobile
- [ ] Accessible color contrast (WCAG AA)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Badges provide instant visual feedback about work item state and priority. Consistent color coding helps users quickly scan lists and identify important or ready-to-work items.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Badges represent value object (Status, Priority) visualization
- **Clean Architecture**:
  - Badges are pure presentation components
  - No business logic, just visual mapping
- **Clean Code**:
  - Small, focused components
  - Descriptive prop names
  - Color constants in separate file
- **SOLID**:
  - **SRP**: Badge renders single value with styling
  - **OCP**: Easy to add new status/priority types
  - **DIP**: Badge depends on status/priority enums

## Test Cases

```typescript
// Manual testing - visual verification
// Status badges:
<StatusBadge status="draft" size="medium" />
<StatusBadge status="ready" size="medium" />
<StatusBadge status="in_progress" size="medium" />
<StatusBadge status="completed" size="medium" />
<StatusBadge status="failed" size="medium" />
<StatusBadge status="blocked" size="medium" />
<StatusBadge status="cancelled" size="medium" />

// Priority badges:
<PriorityBadge priority="low" size="medium" />
<PriorityBadge priority="medium" size="medium" />
<PriorityBadge priority="high" size="medium" />
<PriorityBadge priority="critical" size="medium" />

// Verify:
// 1. Each badge shows correct text
// 2. Colors match specification
// 3. Hover shows tooltip with description
// 4. Icons display correctly
// 5. Size variants work (small/medium/large)
// 6. Mobile rendering (smaller on narrow screens)
// 7. Accessible contrast (use Chrome DevTools audit)
```

## Additional Notes

- Badge implementation:
  ```typescript
  interface StatusBadgeProps {
    status: WorkItemStatus;
    size?: 'small' | 'medium' | 'large';
    showIcon?: boolean;
  }

  const STATUS_CONFIG = {
    draft: {
      label: 'Draft',
      color: 'bg-gray-100 text-gray-800',
      icon: FileTextIcon,
      description: 'Work item is in draft state',
    },
    ready: {
      label: 'Ready',
      color: 'bg-blue-100 text-blue-800',
      icon: CheckCircleIcon,
      description: 'Work item is ready to be started',
    },
    // ... more statuses
  };

  export function StatusBadge({ status, size = 'medium', showIcon = true }: StatusBadgeProps) {
    const config = STATUS_CONFIG[status];
    return (
      <span className={`badge ${config.color} ${SIZE_CLASSES[size]}`} title={config.description}>
        {showIcon && <config.icon />}
        {config.label}
      </span>
    );
  }
  ```
- Use Lucide React icons for consistent icon set
- Tooltip library: built-in HTML title attribute or custom tooltip component
- Consider pulse animation for "in_progress" status
- Consider danger styling for "blocked" to draw attention
- Color constants in `frontend/src/utils/planning/constants.ts`

## References

- Tailwind badge patterns: https://tailwindui.com/components/application-ui/elements/badges
- WCAG contrast checker: https://webaim.org/resources/contrastchecker/
- Lucide icons: https://lucide.dev/icons/
