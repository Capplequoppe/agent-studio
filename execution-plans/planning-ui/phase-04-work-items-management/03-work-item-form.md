# Task 4.3: Work Item Form (Create/Edit)

## Description

Implement a comprehensive form for creating and editing work items with all fields including markdown body, acceptance criteria, priority, and template-specific metadata.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/WorkItemForm.tsx`
- [ ] Form fields:
  - Title (required, max 200 characters)
  - Description (required, max 500 characters)
  - Epic (required, dropdown of plan epics)
  - Priority (required, radio buttons: low, medium, high, critical)
  - Acceptance Criteria (list of strings, add/remove items)
  - Markdown Body (textarea with preview toggle)
  - Template Metadata (conditional, based on template type)
- [ ] Markdown editor with:
  - Tabs: "Edit" and "Preview"
  - Toolbar with formatting buttons (bold, italic, code, link)
  - Live character count
  - Syntax help link
- [ ] Acceptance criteria:
  - Dynamic list (add/remove items)
  - Reorder via drag-and-drop
  - Checkbox for completion (edit mode only, read-only)
- [ ] Client-side validation with error messages
- [ ] Submit button disabled during API call
- [ ] Cancel button to close form
- [ ] Success notification on create/update
- [ ] Error handling with retry option
- [ ] Form pre-fills for edit mode
- [ ] Dirty form detection (warn on close with unsaved changes)
- [ ] Mobile responsive layout (stacked fields)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The work item form is the primary interface for defining tasks. A rich editing experience with markdown support enables detailed task descriptions and structured acceptance criteria.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Form captures WorkItem entity with value objects (Priority, Status, Body, AcceptanceCriteria)
- **Clean Architecture**:
  - Form is presentation component
  - Validation logic extracted to validators
  - Form depends on mutation hooks
- **Clean Code**:
  - Extract markdown editor as separate component
  - Extract acceptance criteria editor as separate component
  - Validation functions testable in isolation
- **SOLID**:
  - **SRP**: Form handles UI, sub-components handle specific fields
  - **OCP**: Easy to add new fields without changing form structure
  - **DIP**: Form depends on hook interfaces

## Test Cases

```typescript
// Manual testing workflow
// Create mode:
// 1. Click "Create Work Item" button
// 2. Form opens with empty fields
// 3. Leave required fields empty, submit - validation errors
// 4. Fill title, description, select epic
// 5. Select priority: high
// 6. Add acceptance criteria: "Criterion 1"
// 7. Click "Add Criterion" - new input appears
// 8. Add "Criterion 2", "Criterion 3"
// 9. Remove "Criterion 2" - list updates
// 10. Switch to "Body" field, enter markdown
// 11. Click "Preview" tab - markdown renders
// 12. Click "Edit" tab - back to raw markdown
// 13. Submit - loading state shows
// 14. Success - work item appears in list

// Edit mode:
// 15. Click "Edit" on existing work item
// 16. Form pre-fills with all data
// 17. Modify title and add acceptance criterion
// 18. Try to close - dirty form warning appears
// 19. Confirm close or save changes
// 20. Submit - optimistic update

// Mobile:
// 21. Open form on mobile - fields stack vertically
// 22. Markdown editor full width
```

## Additional Notes

- Use `useCreateWorkItem()` and `useUpdateWorkItem()` mutation hooks
- Determine mode via props: `mode: 'create' | 'edit'` and `initialData?: WorkItem`
- Validation rules:
  ```typescript
  const validate = (values: WorkItemFormData) => {
    const errors: FormErrors = {};
    if (!values.title.trim()) errors.title = 'Title is required';
    if (!values.description.trim()) errors.description = 'Description is required';
    if (!values.epicRef) errors.epicRef = 'Epic is required';
    if (!values.priority) errors.priority = 'Priority is required';
    if (values.acceptanceCriteria.length === 0) {
      errors.acceptanceCriteria = 'At least one criterion required';
    }
    return errors;
  };
  ```
- Markdown editor toolbar buttons insert markdown syntax at cursor
- Consider using a markdown editor library (e.g., `@uiw/react-md-editor`) for better UX
- Acceptance criteria reordering uses same drag-and-drop library as epic reordering
- Template metadata fields conditional:
  - Execution Plan template: files[], testCases, additionalNotes, architectureNotes
  - Generic template: no additional fields
- Auto-save draft to localStorage every 30 seconds (future enhancement)

## References

- Markdown editor: https://uiwjs.github.io/react-md-editor/
- Form validation: https://react-hook-form.com/get-started#SchemaValidation
