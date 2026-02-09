# Task 2.4: Plan Deletion

## Description

Implement plan deletion with confirmation modal to prevent accidental deletions. Handle cascading effects (warn if plan has epics/work items) and provide clear feedback.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/components/planning/DeletePlanModal.tsx`
- [ ] Delete button in plan detail page header
- [ ] Confirmation modal displays:
  - Warning message: "Are you sure you want to delete this plan?"
  - Plan title (highlighted, sanitized)
  - Warning if plan has epics/work items: "This plan contains X epics and Y work items. All data will be permanently deleted."
  - Cancel button (default focus)
  - Delete button (danger variant, requires confirmation)
- [ ] Delete button shows loading state during API call
- [ ] Success notification after deletion
- [ ] Navigate to `/plans` after successful deletion
- [ ] Error handling with retry option
- [ ] Optimistic removal from plans list (React Query Phase 1.3)
- [ ] Keyboard shortcuts: Esc to cancel, Enter to confirm

### Security Requirements (Phase 0.4)
- [ ] Plan title sanitized in modal (prevent XSS)
- [ ] No sensitive data in confirmation message
- [ ] Deletion requires authentication (if auth enabled Phase 0.8)

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Modal traps focus (no tabbing outside modal)
- [ ] Cancel button receives focus on modal open
- [ ] Modal has descriptive aria-label
- [ ] Esc key closes modal
- [ ] Screen reader announces modal open
- [ ] Delete button clearly indicates danger (color + text)
- [ ] Warning count announced ("This plan contains 5 epics")

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Modal renders with plan title
  - Cancel button closes modal
  - Delete button calls mutation
  - Shows warning for plans with data
  - Handles API errors
  - Keyboard shortcuts work (Esc, Enter)
  - Focus trap works
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Track deletion events for analytics
- [ ] Log deletion errors to Sentry
- [ ] Monitor deletion success rate

## How It Contributes to the Overall Execution Plan

Deletion is a critical but dangerous operation. A well-designed deletion flow with clear warnings prevents data loss while remaining accessible for intentional deletions. This completes the full CRUD cycle for plans.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Deletion removes Plan aggregate root and all child entities (epics, work items)
- **Clean Architecture**:
  - Modal is presentation layer
  - Deletion logic delegated to mutation hook
  - Navigation handled by routing layer
- **Clean Code**:
  - Explicit confirmation prevents accidents (measure twice, cut once)
  - Clear warning messages about consequences
  - Separate concerns: modal for UI, hook for deletion
- **SOLID**:
  - **SRP**: Modal handles confirmation UI, hook handles deletion
  - **OCP**: Easy to add pre-deletion checks without changing modal
  - **DIP**: Modal depends on mutation hook interface

## Test Cases

### Unit Tests (Vitest + React Testing Library)
```typescript
// frontend/src/components/planning/__tests__/DeletePlanModal.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeletePlanModal } from '../DeletePlanModal';

describe('DeletePlanModal', () => {
  it('renders modal with plan title', () => {
    const plan = { id: '1', title: 'Test Plan', epics: [], workItems: [] };
    render(<DeletePlanModal plan={plan} isOpen onClose={vi.fn()} />);

    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    expect(screen.getByText('Test Plan')).toBeInTheDocument();
  });

  it('shows warning when plan has data', () => {
    const plan = {
      id: '1',
      title: 'Test Plan',
      epics: [{ id: 'e1' }],
      workItems: [{ id: 'w1' }, { id: 'w2' }],
    };
    render(<DeletePlanModal plan={plan} isOpen onClose={vi.fn()} />);

    expect(screen.getByText(/contains 1 epic.*2 work items/i)).toBeInTheDocument();
  });

  it('closes modal on cancel', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<DeletePlanModal plan={plan} isOpen onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('closes modal on Esc key', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<DeletePlanModal plan={plan} isOpen onClose={onClose} />);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('deletes plan on confirm', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<DeletePlanModal plan={plan} isOpen onDelete={onDelete} />);

    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(onDelete).toHaveBeenCalledWith(plan.id);
  });

  it('traps focus within modal', async () => {
    const user = userEvent.setup();
    render(<DeletePlanModal plan={plan} isOpen onClose={vi.fn()} />);

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    const deleteBtn = screen.getByRole('button', { name: /delete/i });

    // Tab from cancel to delete
    await user.tab();
    expect(deleteBtn).toHaveFocus();

    // Tab from delete wraps to cancel
    await user.tab();
    expect(cancelBtn).toHaveFocus();
  });

  it('sanitizes plan title to prevent XSS', () => {
    const plan = { id: '1', title: '<script>alert("xss")</script>', epics: [], workItems: [] };
    render(<DeletePlanModal plan={plan} isOpen onClose={vi.fn()} />);

    expect(screen.queryByText(/<script>/)).not.toBeInTheDocument();
  });
});
```

### Manual Testing Workflow
```bash
# 1. Navigate to plan detail page
# 2. Click "Delete" button
# 3. Confirmation modal opens
# 4. Verify modal shows plan title (sanitized)
# 5. Verify Cancel button has focus
# 6. Tab through modal - focus stays trapped
# 7. Create plan with epics and work items
# 8. Try to delete - verify warning about contained data
# 9. Click "Cancel" - modal closes, plan not deleted
# 10. Click "Delete" again - modal opens
# 11. Click "Delete" button in modal
# 12. Loading state shows on button
# 13. Success notification appears
# 14. Redirected to /plans
# 15. Plan no longer in list
# 16. Navigate to deleted plan ID - 404 error

# Error handling:
# 17. Simulate API error (kill backend)
# 18. Try to delete - error notification shows
# 19. Modal remains open with retry option

# Keyboard navigation:
# 20. Press Tab - focus moves to Delete button
# 21. Press Shift+Tab - focus moves back to Cancel
# 22. Press Esc - modal closes

# Screen reader:
# 23. Open modal - announces "Delete plan" dialog
# 24. Announces warning about data loss
```

## Additional Notes

### Implementation Details
- Use `useDeletePlan()` mutation hook from Phase 1.3
- Confirmation modal should require explicit action (no auto-dismiss)
- Consider two-step confirmation for plans with many items (type plan title to confirm)
- Backend should handle cascading deletion (delete epics, work items, dependencies)
- Consider soft delete with restore option (future enhancement)
- Add undo toast notification after deletion (future enhancement)

### Optimistic Updates (React Query Phase 1.3)
```typescript
const deletePlan = useDeletePlan({
  onMutate: async (planId) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries(['plans']);

    // Snapshot previous value
    const previous = queryClient.getQueryData(['plans']);

    // Optimistically remove from cache
    queryClient.setQueryData(['plans'], (old: Plan[]) =>
      old.filter((p) => p.id !== planId)
    );

    return { previous };
  },
  onError: (error, planId, context) => {
    // Rollback on error
    if (context?.previous) {
      queryClient.setQueryData(['plans'], context.previous);
    }
    toast.error('Failed to delete plan. Please try again.');
  },
  onSuccess: () => {
    toast.success('Plan deleted successfully');
    navigate('/plans');
  },
});
```

### Accessibility - Focus Trap (WCAG 2.1 AA)
```typescript
import { FocusTrap } from '@headlessui/react';

function DeletePlanModal({ isOpen, onClose, plan }) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      cancelRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onClose={onClose} initialFocus={cancelRef}>
      <Dialog.Panel aria-labelledby="modal-title">
        <Dialog.Title id="modal-title">Delete Plan</Dialog.Title>
        {/* ... */}
        <button ref={cancelRef} onClick={onClose}>Cancel</button>
        <button onClick={handleDelete}>Delete</button>
      </Dialog.Panel>
    </Dialog>
  );
}
```

### Security Considerations (Phase 0.4)
- Sanitize plan title in modal:
  ```typescript
  import DOMPurify from 'dompurify';
  const sanitizedTitle = DOMPurify.sanitize(plan.title, { ALLOWED_TAGS: [] });
  ```
- Or use text content (React escapes by default):
  ```tsx
  <strong>{plan.title}</strong> {/* Safe - React escapes */}
  ```

### Error Handling
- Handle specific error codes:
  ```typescript
  onError: (error) => {
    if (error.status === 404) {
      toast.error('Plan not found. It may have already been deleted.');
      navigate('/plans');
    } else if (error.status === 403) {
      toast.error('You do not have permission to delete this plan.');
    } else {
      toast.error('Failed to delete plan. Please try again.');
      // Log to Sentry (Phase 0.3)
      Sentry.captureException(error, {
        tags: { component: 'DeletePlanModal', planId: plan.id },
      });
    }
  }
  ```

## References

- Confirmation patterns: https://ux.stackexchange.com/questions/85641/best-practice-for-confirmation-dialogs
- Danger actions: https://www.nngroup.com/articles/confirmation-dialog/
