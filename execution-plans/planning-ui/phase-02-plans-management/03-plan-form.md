# Task 2.3: Plan Form (Create/Edit)

## Description

Implement a reusable form component for creating and editing plans. The form validates input, handles submission, and provides clear feedback. It should work both as a modal and standalone page.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/components/planning/PlanForm.tsx`
- [ ] Form fields:
  - Title (required, max 200 characters, validated)
  - Description (required, max 2000 characters, textarea, validated)
- [ ] Client-side validation with Zod schema (from Phase 1.1)
- [ ] Submit button disabled during API call (loading state)
- [ ] Cancel button to close/navigate back
- [ ] Success notification on create/update
- [ ] Error handling with user-friendly messages (not raw API errors)
- [ ] Form pre-fills for edit mode (receives existing plan data)
- [ ] Keyboard shortcuts: Enter to submit, Esc to cancel
- [ ] Mobile responsive layout

### Security Requirements (Phase 0.4)
- [ ] Input sanitization on client (prevent script injection)
- [ ] Server-side validation (primary defense, client is secondary)
- [ ] No sensitive data in error messages
- [ ] CSRF protection if using cookies (Phase 0.8)

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Form inputs have associated labels (not placeholders as labels)
- [ ] Error messages announced by screen reader (aria-live)
- [ ] Required fields marked with aria-required="true"
- [ ] Error fields have aria-invalid="true" and aria-describedby
- [ ] Focus moves to first error on validation failure
- [ ] Character count visible and announced
- [ ] Cancel button accessible via keyboard (Esc key)

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Validates required fields
  - Shows error for title > 200 chars
  - Shows error for description > 2000 chars
  - Submits valid data
  - Pre-fills form in edit mode
  - Handles API errors gracefully
  - Keyboard shortcuts work (Enter, Esc)
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Track form submission success/failure
- [ ] Log validation errors (client-side vs server-side)

## How It Contributes to the Overall Execution Plan

The plan form is the primary interface for creating and editing plans. A well-designed form with clear validation ensures data quality and provides a smooth user experience for the most common plan operations.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Form captures Plan aggregate root creation/update data
- **Clean Architecture**:
  - Form is a presentation component (outer layer)
  - Validation logic can be extracted to application layer
  - Form depends on hooks, not API client
- **Clean Code**:
  - Single Responsibility: form handles input capture and validation
  - Descriptive field names and error messages
  - Extract validation logic to separate functions
- **SOLID**:
  - **SRP**: Form handles UI, hooks handle data submission
  - **OCP**: Easy to add new fields without changing form structure
  - **DIP**: Form depends on mutation hooks interface

## Test Cases

### Unit Tests (Vitest + React Testing Library)
```typescript
// frontend/src/components/planning/__tests__/PlanForm.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanForm } from '../PlanForm';

describe('PlanForm', () => {
  it('validates required title field', async () => {
    const user = userEvent.setup();
    render(<PlanForm mode="create" onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(screen.getByText(/title is required/i)).toBeInTheDocument();
  });

  it('validates title max length (200 chars)', async () => {
    const user = userEvent.setup();
    const longTitle = 'a'.repeat(201);
    render(<PlanForm mode="create" onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText(/title/i), longTitle);
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(screen.getByText(/title must be 200 characters or less/i)).toBeInTheDocument();
  });

  it('pre-fills form in edit mode', () => {
    const plan = { id: '1', title: 'Test Plan', description: 'Test desc' };
    render(<PlanForm mode="edit" initialData={plan} onSubmit={vi.fn()} />);

    expect(screen.getByLabelText(/title/i)).toHaveValue('Test Plan');
    expect(screen.getByLabelText(/description/i)).toHaveValue('Test desc');
  });

  it('submits valid form data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<PlanForm mode="create" onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText(/title/i), 'New Plan');
    await user.type(screen.getByLabelText(/description/i), 'Plan description');
    await user.click(screen.getByRole('button', { name: /submit/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'New Plan',
        description: 'Plan description',
      });
    });
  });

  it('closes form on Esc key', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<PlanForm mode="create" onCancel={onCancel} />);

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });

  it('announces errors to screen reader', async () => {
    const user = userEvent.setup();
    render(<PlanForm mode="create" onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /submit/i }));
    const error = screen.getByText(/title is required/i);
    expect(error).toHaveAttribute('role', 'alert');
  });
});
```

### Manual Testing Workflow
```bash
# Create mode:
# 1. Click "Create Plan" button
# 2. Form opens (modal or page)
# 3. Tab through form - focus order correct
# 4. Leave title empty, submit - validation error shows
# 5. Error announced by screen reader
# 6. Focus moves to title field
# 7. Enter title only, submit - description required error
# 8. Enter valid title and description
# 9. Submit - loading state shows on button
# 10. Success - notification appears, form closes
# 11. New plan appears in plans list

# Edit mode:
# 12. Click "Edit" on existing plan
# 13. Form opens with pre-filled values
# 14. Modify title
# 15. Submit - optimistic update
# 16. Success - plan card updates immediately

# Keyboard shortcuts:
# 17. Open form, press Esc - form closes
# 18. Open form, fill fields, press Enter - form submits

# Security:
# 19. Enter <script>alert('xss')</script> in title
# 20. Submit - script not executed, saved as text
```

## Additional Notes

### Implementation Details
- Use `useCreatePlan()` mutation from Phase 1.3 for create mode
- Use `useUpdatePlan()` mutation from Phase 1.3 for edit mode
- Determine mode via props: `mode: 'create' | 'edit'` and `initialData?: Plan`
- Consider using react-hook-form for form state management (optional)
- Show character count for description field
- Dirty form detection: warn user if closing with unsaved changes
- Auto-save draft to localStorage (future enhancement)

### Validation with Zod (Phase 1.1)
```typescript
import { z } from 'zod';

const planFormSchema = z.object({
  title: z.string()
    .min(1, 'Title is required')
    .max(200, 'Title must be 200 characters or less')
    .trim(),
  description: z.string()
    .min(1, 'Description is required')
    .max(2000, 'Description must be 2000 characters or less')
    .trim(),
});

type PlanFormData = z.infer<typeof planFormSchema>;

const handleSubmit = (data: PlanFormData) => {
  const result = planFormSchema.safeParse(data);
  if (!result.success) {
    setErrors(result.error.flatten().fieldErrors);
    return;
  }
  // Submit valid data
};
```

### Accessibility Best Practices
- Use semantic HTML with proper labels:
  ```tsx
  <label htmlFor="plan-title">
    Title <span aria-label="required">*</span>
  </label>
  <input
    id="plan-title"
    type="text"
    aria-required="true"
    aria-invalid={!!errors.title}
    aria-describedby={errors.title ? 'title-error' : undefined}
  />
  {errors.title && (
    <div id="title-error" role="alert" className="error">
      {errors.title}
    </div>
  )}
  ```
- Focus management:
  ```tsx
  useEffect(() => {
    if (errors.title) {
      titleInputRef.current?.focus();
    }
  }, [errors]);
  ```
- Character count announcements:
  ```tsx
  <div aria-live="polite" aria-atomic="true">
    {description.length} / 2000 characters
  </div>
  ```

### Security Considerations (Phase 0.4)
- Client-side validation is UX, not security (server validates too)
- Use controlled inputs (no `dangerouslySetInnerHTML`)
- React escapes by default, so `<input value={title} />` is safe
- Sanitize only if rendering markdown preview:
  ```typescript
  import DOMPurify from 'dompurify';
  const safeHTML = DOMPurify.sanitize(markdownToHTML(description));
  ```

### Error Handling
- Map API errors to field errors:
  ```typescript
  onError: (error) => {
    if (error.status === 409) {
      setErrors({ title: 'A plan with this title already exists' });
    } else {
      toast.error('Failed to save plan. Please try again.');
    }
  }
  ```
- Log errors to Sentry (Phase 0.3)

## References

- React Hook Form: https://react-hook-form.com/
- Form validation patterns: https://tailwindcss.com/docs/forms
