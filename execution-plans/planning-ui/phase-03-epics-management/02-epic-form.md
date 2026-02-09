# Task 3.2: Epic Form (Create/Edit)

## Description

Implement a reusable form component for creating and editing epics. Support parent epic selection for nested epics, order specification, and validation.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/components/planning/EpicForm.tsx`
- [ ] Form fields:
  - Title (required, max 200 characters, validated with Zod)
  - Description (required, max 2000 characters, textarea, validated)
  - Order (required, positive integer, auto-suggested)
  - Parent Epic (optional, dropdown of available epics)
  - Status (draft, active, completed, cancelled - edit mode only)
- [ ] Client-side validation with Zod schema (from Phase 1.1)
- [ ] Prevent circular parent references (epic can't be its own parent or descendant)
- [ ] Order auto-suggestion (next available order number)
- [ ] Submit button disabled during API call
- [ ] Cancel button to close form
- [ ] Success notification on create/update
- [ ] Error handling with user-friendly messages
- [ ] Form pre-fills for edit mode
- [ ] Keyboard shortcuts: Enter to submit, Esc to cancel
- [ ] Mobile responsive layout

### Security Requirements (Phase 0.4)
- [ ] Input sanitization on client (prevent script injection)
- [ ] Server-side validation (primary defense)
- [ ] No sensitive data in error messages

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Form inputs have associated labels
- [ ] Error messages announced by screen reader (aria-live)
- [ ] Required fields marked with aria-required="true"
- [ ] Error fields have aria-invalid="true" and aria-describedby
- [ ] Focus moves to first error on validation failure
- [ ] Parent epic dropdown keyboard accessible
- [ ] Character count visible and announced

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Validates required fields
  - Prevents circular parent references
  - Auto-suggests next order number
  - Pre-fills form in edit mode
  - Handles API errors
  - Keyboard shortcuts work
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Track form submission success/failure
- [ ] Log validation errors

## How It Contributes to the Overall Execution Plan

The epic form enables users to structure their plans into organized phases. Parent epic selection supports nested hierarchies for complex execution plans.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Form captures Epic entity creation/update data within Plan aggregate
- **Clean Architecture**:
  - Form is presentation component
  - Validation logic can be extracted
  - Form depends on mutation hooks
- **Clean Code**:
  - Validation functions extracted and testable
  - Clear field labels and help text
  - Error messages actionable and specific
- **SOLID**:
  - **SRP**: Form handles UI, hooks handle submission
  - **OCP**: Easy to add fields without changing structure
  - **DIP**: Form depends on hook interfaces

## Test Cases

```typescript
// Manual testing workflow
// Create mode:
// 1. Click "Create Epic" button
// 2. Form opens with auto-suggested order number
// 3. Leave title empty, submit - validation error
// 4. Enter title and description
// 5. Select parent epic from dropdown (optional)
// 6. Submit - loading state shows
// 7. Success - epic appears in list

// Edit mode:
// 8. Click "Edit" on existing epic
// 9. Form pre-fills with epic data
// 10. Change parent epic
// 11. Try to set epic as its own parent - validation error
// 12. Change order to conflict with another epic - suggestion shown
// 13. Submit - optimistic update

// Nested epic validation:
// 14. Create epic A
// 15. Create epic B with parent A
// 16. Try to edit epic A with parent B (circular) - error
```

## Additional Notes

- Use `useCreateEpic()` and `useUpdateEpic()` mutation hooks
- Auto-suggest order: `Math.max(...epics.map(e => e.order)) + 1`
- Parent epic dropdown excludes:
  - Current epic (in edit mode)
  - Child epics of current epic (prevent circular references)
  - Grandchild epics (enforce max nesting depth)
- Validation rules:
  ```typescript
  const validate = (values: EpicFormData) => {
    const errors: FormErrors = {};
    if (!values.title.trim()) errors.title = 'Title is required';
    if (!values.description.trim()) errors.description = 'Description is required';
    if (values.order < 1) errors.order = 'Order must be positive';
    if (values.parentEpicRef === values.id) {
      errors.parentEpicRef = 'Epic cannot be its own parent';
    }
    return errors;
  };
  ```
- Status field only shown in edit mode (new epics start as 'draft')
- Consider adding color picker for epic color coding (future enhancement)

## References

- Form patterns: https://ux.stackexchange.com/questions/50540/should-select-menus-have-a-default-option
