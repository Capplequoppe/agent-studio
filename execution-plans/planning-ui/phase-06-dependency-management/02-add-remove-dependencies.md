# Task 6.2: Add and Remove Dependencies UI

## Description

Implement UI components for creating and deleting dependency relationships between work items. Includes a form modal for adding dependencies with circular dependency validation and confirmation dialogs for removal.

## Acceptance Criteria

- [ ] Create `AddDependencyModal.tsx` component
- [ ] Modal triggered by "Add Dependency" button in dependency views
- [ ] Form fields:
  - "From" work item dropdown (searchable)
  - "To" work item dropdown (searchable)
  - Description: "Work Item A depends on Work Item B"
  - Preview: Shows direction with arrow (B → A)
- [ ] Validate no circular dependencies before submission
- [ ] Call `POST /api/plans/:id/dependencies` to create
- [ ] Optimistic UI update (add edge to graph immediately)
- [ ] Success notification: "Dependency added"
- [ ] Error notification with rollback if circular dependency detected
- [ ] Close modal on success
- [ ] Create `RemoveDependencyModal.tsx` component
- [ ] Modal triggered by clicking edge in graph or delete button in table
- [ ] Shows dependency details: "Remove dependency: B → A"
- [ ] Confirmation message: "This will unblock work item A if B was the last blocker."
- [ ] Call `DELETE /api/plans/:id/dependencies` with fromId and toId
- [ ] Optimistic UI update (remove edge from graph)
- [ ] Success notification: "Dependency removed"
- [ ] Error handling with rollback
- [ ] Both modals mobile responsive
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Adding and removing dependencies is core workflow for managing work item relationships. This enables teams to model real-world dependencies and update them as plans evolve.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Dependencies represent domain relationships between work items
- **Clean Architecture**:
  - Modal components handle presentation (UI)
  - Validation logic isolated in utility functions
  - API calls delegated to mutation hooks
- **Clean Code**:
  - Clear validation error messages
  - Extract circular dependency check to `detectCircularDependency` utility
  - Descriptive component names
- **SOLID**:
  - **SRP**: Form handles input, mutation hook handles API call
  - **OCP**: Easy to add validation rules without changing form
  - **DIP**: Components depend on mutation hook interface

## Test Cases

```typescript
// Manual testing workflow - Add Dependency
// 1. Navigate to /plans/:id/dependencies (any view)
// 2. Click "Add Dependency" button
// 3. Modal opens with form
// 4. "From" dropdown lists all work items
// 5. Select "Feature A" from dropdown
// 6. "To" dropdown lists all work items
// 7. Select "Feature B" from dropdown
// 8. Preview shows: "Feature A depends on Feature B" with arrow B → A
// 9. Click "Add Dependency" button
// 10. Loading spinner shows briefly
// 11. Success notification: "Dependency added"
// 12. Modal closes
// 13. Graph updates immediately (optimistic)
// 14. Backend API call completes
// 15. Graph re-fetches and stays consistent

// Test circular dependency validation
// 16. Click "Add Dependency" again
// 17. Select "Feature B" from "From" dropdown
// 18. Select "Feature A" from "To" dropdown
// 19. Click "Add Dependency"
// 20. Error notification: "Circular dependency detected. This would create a cycle."
// 21. Form remains open with error message
// 22. Modal stays open for correction

// Manual testing workflow - Remove Dependency
// 23. Click edge in flow view (or delete button in table)
// 24. Confirmation modal opens
// 25. Message: "Remove dependency: Feature B → Feature A?"
// 26. Explanation: "Feature A will be unblocked if this was the last blocker."
// 27. Click "Cancel" - modal closes, no change
// 28. Click edge again - modal reopens
// 29. Click "Remove Dependency"
// 30. Loading spinner shows
// 31. Success notification: "Dependency removed"
// 32. Modal closes
// 33. Graph updates immediately (edge disappears)
// 34. Backend API call completes
// 35. Graph re-fetches and stays consistent

// Error handling
// 36. Kill backend server
// 37. Try to add dependency
// 38. Error notification: "Failed to add dependency. Please try again."
// 39. Graph rolls back to previous state
// 40. Modal remains open for retry
```

## Additional Notes

- Implementation structure:
  ```tsx
  function AddDependencyModal({ planId, isOpen, onClose }: Props) {
    const [fromId, setFromId] = useState('');
    const [toId, setToId] = useState('');

    const { data: workItems } = useQuery({
      queryKey: ['plans', planId, 'work-items'],
      queryFn: () => api.getWorkItems(planId),
    });

    const addDependency = useMutation({
      mutationFn: (data: AddDependencyRequest) =>
        api.addDependency(planId, data),
      onSuccess: () => {
        queryClient.invalidateQueries(['plans', planId, 'dependency-graph']);
        toast.success('Dependency added');
        onClose();
      },
      onError: (error: ApiError) => {
        if (error.status === 400 && error.message.includes('circular')) {
          toast.error('Circular dependency detected. This would create a cycle.');
        } else {
          toast.error('Failed to add dependency. Please try again.');
        }
      },
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();

      if (!fromId || !toId) {
        toast.error('Please select both work items');
        return;
      }

      if (fromId === toId) {
        toast.error('Work item cannot depend on itself');
        return;
      }

      addDependency.mutate({ fromId, toId });
    };

    const fromItem = workItems?.find(wi => wi.id === fromId);
    const toItem = workItems?.find(wi => wi.id === toId);

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Add Dependency">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="from-work-item">From Work Item</label>
            <select
              id="from-work-item"
              value={fromId}
              onChange={e => setFromId(e.target.value)}
              className="w-full"
            >
              <option value="">Select work item...</option>
              {workItems?.map(wi => (
                <option key={wi.id} value={wi.id}>
                  {wi.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="to-work-item">To Work Item (Dependency)</label>
            <select
              id="to-work-item"
              value={toId}
              onChange={e => setToId(e.target.value)}
              className="w-full"
            >
              <option value="">Select work item...</option>
              {workItems?.map(wi => (
                <option key={wi.id} value={wi.id}>
                  {wi.title}
                </option>
              ))}
            </select>
          </div>

          {fromItem && toItem && (
            <div className="p-3 bg-blue-50 rounded">
              <p className="text-sm">
                <strong>{fromItem.title}</strong> depends on{' '}
                <strong>{toItem.title}</strong>
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
                <span>{toItem.title}</span>
                <span>→</span>
                <span>{fromItem.title}</span>
              </div>
            </div>
          )}

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!fromId || !toId || addDependency.isPending}
            >
              {addDependency.isPending ? 'Adding...' : 'Add Dependency'}
            </button>
          </div>
        </form>
      </Modal>
    );
  }

  function RemoveDependencyModal({
    planId,
    dependency,
    isOpen,
    onClose,
  }: Props) {
    const removeDependency = useMutation({
      mutationFn: () =>
        api.removeDependency(planId, dependency.from, dependency.to),
      onSuccess: () => {
        queryClient.invalidateQueries(['plans', planId, 'dependency-graph']);
        toast.success('Dependency removed');
        onClose();
      },
      onError: () => {
        toast.error('Failed to remove dependency. Please try again.');
      },
    });

    const fromItem = dependency.fromWorkItem;
    const toItem = dependency.toWorkItem;

    return (
      <Modal isOpen={isOpen} onClose={onClose} title="Remove Dependency">
        <div className="space-y-4">
          <p>Are you sure you want to remove this dependency?</p>

          <div className="p-3 bg-gray-50 rounded">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{toItem.title}</span>
              <span>→</span>
              <span className="font-semibold">{fromItem.title}</span>
            </div>
            <p className="mt-2 text-sm text-gray-600">
              {fromItem.title} will be unblocked if this was the last blocker.
            </p>
          </div>

          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button
              onClick={() => removeDependency.mutate()}
              disabled={removeDependency.isPending}
              className="bg-red-600 text-white"
            >
              {removeDependency.isPending ? 'Removing...' : 'Remove Dependency'}
            </button>
          </div>
        </div>
      </Modal>
    );
  }
  ```

- Searchable dropdowns for large work item lists (use `react-select` or similar)
- Optimistic updates pattern:
  ```typescript
  onMutate: async (newDependency) => {
    await queryClient.cancelQueries(['plans', planId, 'dependency-graph']);
    const previousGraph = queryClient.getQueryData(['plans', planId, 'dependency-graph']);

    queryClient.setQueryData(['plans', planId, 'dependency-graph'], (old: DependencyGraph) => ({
      ...old,
      edges: [...old.edges, { from: newDependency.toId, to: newDependency.fromId }],
    }));

    return { previousGraph };
  },
  onError: (err, newDependency, context) => {
    queryClient.setQueryData(['plans', planId, 'dependency-graph'], context.previousGraph);
  },
  ```

- Circular dependency validation happens server-side (backend enforces DAG)
- Show work item status in dropdown for context
- Consider batch operations: select multiple work items, apply same dependency
- Add keyboard shortcuts: Esc to close modal, Enter to submit

## References

- Backend API: `POST /api/plans/:id/dependencies`, `DELETE /api/plans/:id/dependencies`
- Circular dependency error: HTTP 400 with message
- React Query optimistic updates: https://tanstack.com/query/latest/docs/react/guides/optimistic-updates
