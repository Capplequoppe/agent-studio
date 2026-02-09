# Task 1.5: Base Component Patterns (Build-as-Needed)

## Status
Not Started

## Description

Define component patterns and create placeholder files for base UI components that will be built incrementally as-needed in Phase 2 and beyond. This addresses **Critical Finding C-25** (over-engineering foundation) by deferring implementation until components are actually needed.

Instead of pre-building 10 component variants upfront, this task establishes:
- **Component Patterns:** Documented patterns for buttons, modals, forms, inputs
- **Placeholder Files:** Empty component files with TypeScript interfaces
- **Utility Functions:** Formatters and validators needed across components
- **Build-as-Needed Philosophy:** Implement components when first used, not speculatively

## Acceptance Criteria

- [ ] Create `frontend/src/components/ui/` directory structure
- [ ] Create placeholder component files with TypeScript interfaces (no implementation):
  - `Button.tsx` - Interface for button variants
  - `Modal.tsx` - Interface for modal component
  - `Input.tsx` - Interface for text input
  - `TextArea.tsx` - Interface for textarea
  - `Select.tsx` - Interface for dropdown
  - `Badge.tsx` - Interface for status badges
  - `Card.tsx` - Interface for card layout
- [ ] Create `frontend/src/utils/formatters.ts` with utility functions
- [ ] Create `frontend/src/utils/validators.ts` with validation rules
- [ ] Create `frontend/src/utils/constants.ts` with enums and options
- [ ] Document component patterns in `frontend/COMPONENT_PATTERNS.md`
- [ ] Export all components from `frontend/src/components/ui/index.ts`
- [ ] No TypeScript errors (`pnpm typecheck`)

## Implementation Steps

### 1. Create Component Placeholder Files

Create `frontend/src/components/ui/Button.tsx`:

```typescript
/**
 * Button component (to be implemented in Phase 2)
 *
 * Pattern: Variants for visual hierarchy
 * - primary: Main call-to-action (blue background)
 * - secondary: Secondary actions (gray background)
 * - danger: Destructive actions (red background)
 * - ghost: Subtle actions (transparent background)
 *
 * Usage:
 * <Button variant="primary" onClick={handleSave}>Save</Button>
 * <Button variant="danger" onClick={handleDelete}>Delete</Button>
 */

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

export function Button(_props: ButtonProps) {
  throw new Error('Button not implemented yet. Implement when first used in Phase 2.');
}
```

Create `frontend/src/components/ui/Modal.tsx`:

```typescript
/**
 * Modal component (to be implemented in Phase 2)
 *
 * Pattern: Portal-based modal with backdrop
 * - Renders to document.body via React Portal
 * - Closes on backdrop click or Escape key
 * - Traps focus within modal
 *
 * Usage:
 * <Modal isOpen={isOpen} onClose={handleClose} title="Create Plan">
 *   <PlanForm onSubmit={handleSubmit} />
 * </Modal>
 */

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal(_props: ModalProps) {
  throw new Error('Modal not implemented yet. Implement when first used in Phase 2.');
}
```

Create `frontend/src/components/ui/Input.tsx`:

```typescript
/**
 * Input component (to be implemented in Phase 2)
 *
 * Pattern: Labeled text input with validation
 * - Label positioned above input
 * - Error message displayed below input
 * - Required indicator (asterisk)
 *
 * Usage:
 * <Input
 *   label="Plan Title"
 *   value={title}
 *   onChange={setTitle}
 *   error={errors.title}
 *   required
 * />
 */

export interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  type?: 'text' | 'email' | 'password';
}

export function Input(_props: InputProps) {
  throw new Error('Input not implemented yet. Implement when first used in Phase 2.');
}
```

Create similar placeholder files for:
- `TextArea.tsx`
- `Select.tsx`
- `Badge.tsx`
- `Card.tsx`

### 2. Create Utility Functions (Implement Now)

Create `frontend/src/utils/formatters.ts`:

```typescript
/**
 * Format date to readable string
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return formatDate(d);
}

/**
 * Format status to human-readable label
 */
export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    ready: 'Ready',
    in_progress: 'In Progress',
    blocked: 'Blocked',
    completed: 'Completed',
    failed: 'Failed',
  };

  return statusMap[status] || status;
}

/**
 * Format priority to human-readable label
 */
export function formatPriority(priority: string): string {
  const priorityMap: Record<string, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    critical: 'Critical',
  };

  return priorityMap[priority] || priority;
}
```

Create `frontend/src/utils/validators.ts`:

```typescript
/**
 * Validate required field
 */
export function validateRequired(value: string | undefined): string | undefined {
  if (!value || value.trim() === '') {
    return 'This field is required';
  }
  return undefined;
}

/**
 * Validate UUID format
 */
export function validateUUID(value: string): string | undefined {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(value)) {
    return 'Invalid ID format';
  }

  return undefined;
}

/**
 * Validate minimum length
 */
export function validateMinLength(value: string, minLength: number): string | undefined {
  if (value.length < minLength) {
    return `Must be at least ${minLength} characters`;
  }
  return undefined;
}

/**
 * Validate maximum length
 */
export function validateMaxLength(value: string, maxLength: number): string | undefined {
  if (value.length > maxLength) {
    return `Must be at most ${maxLength} characters`;
  }
  return undefined;
}
```

Create `frontend/src/utils/constants.ts`:

```typescript
/**
 * Work item status options
 */
export const STATUS_OPTIONS = [
  { value: 'ready', label: 'Ready' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
] as const;

/**
 * Work item priority options
 */
export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
] as const;

/**
 * Status color mapping for badges
 */
export const STATUS_COLORS: Record<string, string> = {
  ready: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  blocked: 'bg-red-100 text-red-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-gray-100 text-gray-800',
};

/**
 * Priority color mapping for badges
 */
export const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-gray-100 text-gray-800',
  medium: 'bg-blue-100 text-blue-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800',
};
```

### 3. Document Component Patterns

Create `frontend/COMPONENT_PATTERNS.md`:

```markdown
# Component Patterns

This document defines patterns for UI components. Components are implemented as-needed in Phase 2 and beyond, not upfront.

## Philosophy

**Build-as-Needed, Not Speculatively:**
- Implement components when first used in a feature
- Don't pre-build variants that may never be needed
- Start simple, add complexity only when required

## Button Pattern

### Variants
- **primary:** Main call-to-action (Save, Create, Submit)
- **secondary:** Secondary actions (Cancel, Close)
- **danger:** Destructive actions (Delete, Remove)
- **ghost:** Subtle actions (View Details, Edit)

### States
- **default:** Normal state
- **hover:** On mouse hover
- **disabled:** Non-interactive
- **loading:** Show spinner, disable interaction

### Implementation
Implement when first needed in Phase 2 (Plans list page).

## Modal Pattern

### Behavior
- Portal-based (renders to `document.body`)
- Closes on backdrop click
- Closes on Escape key
- Traps focus within modal
- Prevents body scroll when open

### Sizes
- **sm:** 400px width (simple forms)
- **md:** 600px width (standard forms)
- **lg:** 800px width (complex forms)
- **xl:** 1000px width (multi-column layouts)

### Implementation
Implement when first needed in Phase 2 (Create Plan modal).

## Form Inputs Pattern

### Common Props
- `label`: Field label (required)
- `error`: Validation error message
- `required`: Show asterisk, validate on submit
- `disabled`: Non-interactive state

### Implementation
Implement when first needed in Phase 2 (Plan form).

## Badge Pattern

### Usage
Display status, priority, or category tags.

### Color Mapping
Use constants from `utils/constants.ts`:
- Status: `STATUS_COLORS`
- Priority: `PRIORITY_COLORS`

### Implementation
Implement when first needed in Phase 2 (Plans list).
```

### 4. Export Barrel File

Create `frontend/src/components/ui/index.ts`:

```typescript
// UI components (placeholders until implemented)
export * from './Button';
export * from './Modal';
export * from './Input';
export * from './TextArea';
export * from './Select';
export * from './Badge';
export * from './Card';
```

## Additional Notes

### Why Defer Implementation?

**Problem with Upfront Implementation:**
- Build components that may never be used
- Guess at requirements (wrong guesses = rework)
- Over-engineer with unnecessary variants

**Benefits of Build-as-Needed:**
- Implement only what's needed
- Design based on actual requirements
- Faster initial setup (less code to write)

### When to Implement Components

**Phase 2 (Plans Management):**
- Button (for Create Plan button)
- Modal (for Create Plan modal)
- Input (for plan title/description)
- Badge (for plan status)

**Phase 3 (Epics Management):**
- Card (for epic cards)

**Phase 4 (Work Items Management):**
- TextArea (for work item body)
- Select (for status/priority dropdowns)

**Phase 5 (Kanban Board):**
- Drag-drop components (react-beautiful-dnd)

### Component Library Alternative

Consider using a UI library if team prefers:
- **shadcn/ui:** Copy-paste components (Radix UI + Tailwind)
- **Headless UI:** Unstyled accessible components
- **Radix UI:** Low-level primitives

For MVP, build-as-needed is simpler and faster.

## Test Cases

### Utility Functions
1. Run `formatDate(new Date('2026-02-09'))`
2. Verify output: "Feb 9, 2026"

3. Run `formatRelativeTime(new Date(Date.now() - 3600000))`
4. Verify output: "1 hour ago"

5. Run `validateRequired('')`
6. Verify output: "This field is required"

7. Run `validateUUID('invalid')`
8. Verify output: "Invalid ID format"

### Component Placeholders
1. Import `Button` component
2. Attempt to render `<Button>Click</Button>`
3. Verify error thrown: "Button not implemented yet"

## How It Contributes to the Overall Execution Plan

This task establishes **component discipline** that:
- **Prevents Over-Engineering:** Build only what's needed
- **Accelerates Development:** Less upfront code to write
- **Reduces Rework:** Design based on actual requirements, not guesses
- **Maintains Consistency:** Documented patterns ensure consistent implementation

**Unblocks:**
- Phase 2: Plans Management (implement Button, Modal, Input as-needed)
- Phase 3: Epics Management (implement Card as-needed)
- All subsequent phases (all rely on consistent component patterns)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD (Domain-Driven Design)
- **Ubiquitous Language:** Component props match domain terms (status, priority)
- **Value Objects:** Constants serve as value objects (STATUS_OPTIONS)

### Clean Architecture
- **Presentation Layer:** Components are presentation primitives (outermost layer)
- **Pure Components:** Props in, JSX out (no business logic in components)

### Clean Code
- **YAGNI:** You Aren't Gonna Need It (don't build unused components)
- **Simple Design:** Simplest solution that works (defer complexity)
- **Self-Documenting:** Component interfaces document expected props

### SOLID Principles
- **SRP:** Each component has single UI responsibility
- **OCP:** Extendable via props without modifying component
- **ISP:** Components accept only necessary props (not bloated interfaces)

## References

- Tailwind CSS: https://tailwindcss.com
- React Patterns: https://react.dev/learn
- shadcn/ui (optional): https://ui.shadcn.com
- Headless UI (optional): https://headlessui.com
