# Task 4.4: Work Item Status Transitions

## Description

Implement status transition actions for work items (mark ready, start, cancel) with validation, confirmation where needed, and optimistic UI updates.

**DECISION REQUIRED:** This task addresses **Critical Finding C-16 (Broken Start Work Workflow)**. You must choose:
- **Option A:** Implement Task Integration (Task 4.6) to enable Start Work button
- **Option B:** Remove Start button and use manual status transition only
- **Option C (Recommended):** Show disabled Start button with clear messaging about future Task integration

See "Decision Matrix" below for guidance.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/WorkItemActions.tsx`
- [ ] Status transition buttons:
  - "Mark Ready" (draft → ready) - always enabled when applicable
  - "Start" (ready → in_progress) - **see Decision Matrix below**
  - "Cancel" (any status → cancelled) - requires confirmation
- [ ] Buttons only visible for valid transitions
- [ ] Optimistic UI update (status changes immediately)
- [ ] Backend API call to persist change
- [ ] Rollback on API error with notification
- [ ] Confirmation modal for "Cancel" action
- [ ] Success toast notifications for transitions
- [ ] **"Start" button handling (choose one):**
  - **Option A:** Disabled with tooltip: "Task integration coming soon. For now, use Edit to change status manually."
  - **Option B:** Hidden (no Start button shown)
  - **Option C:** Enabled with Task bridge integration (requires Task 4.6)
- [ ] Disabled state with tooltip explanation
- [ ] Loading state during API call
- [ ] Keyboard shortcuts (optional): R for ready, S for start, C for cancel
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Status transitions enable workflow progression. Clear, single-click actions make it easy to move work items through their lifecycle, essential for daily execution workflow.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Status transitions enforce WorkItem entity state machine rules
- **Clean Architecture**:
  - Actions component is presentation layer
  - Transition logic delegated to mutation hooks
  - Domain rules enforced by backend
- **Clean Code**:
  - Descriptive action names (markReady, not updateStatus)
  - Single responsibility per button/action
  - Clear error messages
- **SOLID**:
  - **SRP**: Each action handles one transition
  - **OCP**: Easy to add new transitions without changing existing actions
  - **DIP**: Actions depend on mutation hook interfaces

## Test Cases

```typescript
// Manual testing workflow
// 1. Create draft work item
// 2. Verify "Mark Ready" button visible
// 3. Click "Mark Ready" - status changes to ready immediately
// 4. Verify backend receives status update
// 5. Verify "Start" button appears but is disabled
// 6. Hover "Start" - tooltip explains no Task integration
// 7. Verify "Cancel" button visible
// 8. Click "Cancel" - confirmation modal appears
// 9. Modal warns about cancellation
// 10. Confirm - status changes to cancelled
// 11. Success toast notification appears
// 12. Simulate API error (kill backend)
// 13. Try transition - optimistic update happens
// 14. Error toast appears, status rolls back to original

// Status visibility matrix:
// Draft: Show "Mark Ready"
// Ready: Show "Start" (disabled), "Cancel"
// In Progress: Show "Cancel"
// Completed: No transition buttons
// Failed: No transition buttons (future: retry)
// Cancelled: No transition buttons
```

## Decision Matrix: Start Work Button

**Choose the approach that best fits your project:**

| Approach | Pros | Cons | Recommended For |
|----------|------|------|----------------|
| **Option A: Disabled Button** | Clear UX, users see feature coming, easy to enable later | Takes up UI space, may frustrate users | **MVP projects** where Task integration is planned but not yet prioritized |
| **Option B: Hide Button** | Clean UI, no confusion, no broken features | Users don't know feature exists, harder to add later | Projects where Task integration is **not planned** in near future |
| **Option C: Implement Task Bridge** | Full functionality, best UX, no workarounds | Requires additional implementation (Task 4.6), adds complexity | Projects with **Task domain already implemented** in backend |

**Recommendation:** Choose **Option A (Disabled Button)** for MVP. This provides:
- Clear communication about future functionality
- Easy to enable when Task integration is ready (just remove `disabled` prop)
- Better UX than forcing manual status changes

## Additional Notes

### Mutation Hooks

Use mutation hooks: `useMarkWorkItemReady()`, `useStartWorkItem()`, `useCancelWorkItem()`

Optimistic updates pattern:
```typescript
const markReady = useMarkWorkItemReady({
  onMutate: async ({ planId, workItemId }) => {
    // Cancel outgoing queries
    await queryClient.cancelQueries(['plans', planId]);

    // Snapshot previous value
    const previousPlan = queryClient.getQueryData(['plans', planId]);

    // Optimistically update
    queryClient.setQueryData(['plans', planId], (old: Plan) => ({
      ...old,
      workItems: old.workItems.map(wi =>
        wi.id === workItemId ? { ...wi, status: 'ready' } : wi
      ),
    }));

    return { previousPlan };
  },
  onError: (err, variables, context) => {
    // Rollback
    if (context?.previousPlan) {
      queryClient.setQueryData(['plans', variables.planId], context.previousPlan);
    }
    toast.error('Failed to update status');
  },
  onSuccess: () => {
    toast.success('Work item marked as ready');
  },
});
```

### User Messaging

- **Option A (Disabled):** Tooltip text = "Task integration coming soon. For now, use Edit to change status to 'In Progress' manually."
- **Option B (Hidden):** No Start button shown. Users can manually change status via Edit form.
- **Option C (Enabled):** Button calls Task bridge to create Task entity and start work.

### Confirmation Modals

Cancel confirmation modal: "Are you sure you want to cancel this work item? This will stop all progress."

### Future Enhancements

- Consider bulk actions: select multiple work items and apply transition to all
- Add status change history timeline (audit log)
- Add reason field for cancellation

## References

- State machine patterns: https://xstate.js.org/docs/
- Optimistic updates: https://tanstack.com/query/latest/docs/react/guides/optimistic-updates
