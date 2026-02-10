# Component Patterns

This document defines patterns for UI components in the Planning UI. Components are implemented **as-needed** in Phase 2 and beyond, not upfront.

## Philosophy

**Build-as-Needed, Not Speculatively:**
- Implement components when first used in a feature
- Don't pre-build variants that may never be needed
- Start simple, add complexity only when required

**YAGNI Principle:** You Aren't Gonna Need It - defer implementation until actually needed.

## Button Pattern

### Variants
- **primary:** Main call-to-action (Save, Create, Submit) - blue background
- **secondary:** Secondary actions (Cancel, Close) - gray background
- **danger:** Destructive actions (Delete, Remove) - red background
- **ghost:** Subtle actions (View Details, Edit) - transparent background

### States
- **default:** Normal state
- **hover:** On mouse hover (darken background)
- **disabled:** Non-interactive (gray, cursor-not-allowed)
- **loading:** Show spinner, disable interaction

### Sizes
- **sm:** Small buttons (32px height)
- **md:** Medium buttons (40px height, default)
- **lg:** Large buttons (48px height)

### Implementation
Implement when first needed in **Phase 2** (Plans list page - "Create Plan" button).

### Example Usage
```tsx
<Button variant="primary" onClick={handleSave}>Save</Button>
<Button variant="danger" onClick={handleDelete}>Delete</Button>
<Button variant="ghost" size="sm" onClick={handleEdit}>Edit</Button>
```

## Modal Pattern

### Behavior
- **Portal-based:** Renders to `document.body` via React Portal
- **Backdrop:** Click backdrop to close
- **Keyboard:** Press Escape to close
- **Focus trap:** Trap focus within modal when open
- **Scroll lock:** Prevent body scroll when modal is open

### Sizes
- **sm:** 400px width (simple forms, confirmations)
- **md:** 600px width (standard forms, default)
- **lg:** 800px width (complex forms)
- **xl:** 1000px width (multi-column layouts)

### Structure
- **Header:** Title + close button (X icon)
- **Body:** Form or content
- **Footer:** Action buttons (Cancel, Submit)

### Implementation
Implement when first needed in **Phase 2** (Create Plan modal).

### Example Usage
```tsx
<Modal isOpen={isOpen} onClose={handleClose} title="Create Plan" size="md">
  <PlanForm onSubmit={handleSubmit} />
</Modal>
```

## Form Inputs Pattern

### Common Props
All form inputs share these props:
- `label`: Field label (required)
- `value`: Current value
- `onChange`: Value change handler
- `error`: Validation error message (displays below input)
- `required`: Show asterisk, validate on submit
- `disabled`: Non-interactive state
- `placeholder`: Hint text

### Input (Text Field)
Single-line text input for short values (title, name, email).

### TextArea (Multi-line Text)
Multi-line text input for long-form content (description, body, notes).

### Select (Dropdown)
Dropdown for selecting from predefined options (status, priority, category).

### Implementation
Implement when first needed in **Phase 2** (Plan form).

### Example Usage
```tsx
<Input
  label="Plan Title"
  value={title}
  onChange={setTitle}
  error={errors.title}
  required
/>

<TextArea
  label="Description"
  value={description}
  onChange={setDescription}
  rows={4}
/>

<Select
  label="Status"
  value={status}
  onChange={setStatus}
  options={STATUS_OPTIONS}
/>
```

## Badge Pattern

### Usage
Display status, priority, or category tags as small colored pills.

### Variants
- **default:** Gray badge
- **success:** Green badge (completed status)
- **warning:** Yellow badge (in progress status)
- **error:** Red badge (blocked/failed status)
- **info:** Blue badge (ready status)

### Color Mapping
Use constants from `utils/constants.ts`:
- **Status:** `STATUS_COLORS` (ready, in_progress, blocked, completed, failed)
- **Priority:** `PRIORITY_COLORS` (low, medium, high, critical)

### Implementation
Implement when first needed in **Phase 2** (Plans list - display plan status).

### Example Usage
```tsx
<Badge variant="success">Active</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="error">Blocked</Badge>
```

## Card Pattern

### Usage
Container component for grouping related content with visual separation.

### Structure
- **White background** with border
- **Border radius** for rounded corners
- **Shadow** for depth (subtle)
- **Padding** options (none, sm, md, lg)
- **Hover effect** (optional, lift on hover)

### Variants
- **Static:** No interaction (display only)
- **Clickable:** Cursor pointer, hover effect (navigates on click)

### Implementation
Implement when first needed in **Phase 3** (Epic cards in epics list).

### Example Usage
```tsx
<Card padding="md">
  <h3>Epic Title</h3>
  <p>Epic description...</p>
</Card>

<Card onClick={() => navigate(`/epics/${epic.id}`)} padding="md">
  <h3>{epic.title}</h3>
  <Badge variant="info">{epic.status}</Badge>
</Card>
```

## Implementation Schedule

### Phase 2: Plans Management
- **Button** (Create Plan button, form actions)
- **Modal** (Create/Edit Plan modal)
- **Input** (Plan title, description fields)
- **Badge** (Plan status display)

### Phase 3: Epics Management
- **Card** (Epic display cards)

### Phase 4: Work Items Management
- **TextArea** (Work item body)
- **Select** (Status/priority dropdowns)

### Phase 5: Kanban Board
- **Drag-drop components** (react-beautiful-dnd integration)

## Accessibility Guidelines

All components must follow WCAG 2.1 Level AA guidelines:
- **Keyboard navigation:** Full keyboard support (Tab, Enter, Escape, Arrow keys)
- **Focus indicators:** Visible focus outlines
- **ARIA labels:** Proper ARIA attributes for screen readers
- **Color contrast:** Minimum 4.5:1 contrast ratio for text
- **Form labels:** All inputs have associated labels

## Component Library Alternative

If team prefers using an existing library:
- **shadcn/ui:** Copy-paste components built on Radix UI + Tailwind
- **Headless UI:** Unstyled accessible components by Tailwind Labs
- **Radix UI:** Low-level UI primitives with accessibility

For MVP, **build-as-needed custom components** is simpler and faster (no learning curve, no extra dependencies).

## Testing Strategy

### Unit Tests
- Component renders without errors
- Props are passed correctly
- Event handlers are called

### Integration Tests
- Form submission flows
- Modal open/close behavior
- Validation error display

### Visual Regression Tests (Optional)
- Chromatic or Percy for visual diffs
- Catch unintended style changes

## References

- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [shadcn/ui](https://ui.shadcn.com) (optional alternative)
- [Headless UI](https://headlessui.com) (optional alternative)
