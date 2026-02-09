# Task 4.2: Work Item Detail Modal

## Description

Implement a comprehensive detail modal for work items that displays all information including markdown body, acceptance criteria, metadata, and provides quick actions for status transitions.

**SECURITY NOTE:** This task addresses **Critical Finding C-9 (XSS Vulnerability)** by implementing markdown sanitization with `rehype-sanitize` and memoizing markdown rendering to prevent memory leaks.

## Acceptance Criteria

- [ ] Create `frontend/src/components/planning/WorkItemDetail.tsx`
- [ ] Modal displays full work item information:
  - Title (large, prominent)
  - Status and priority badges
  - Epic name with link
  - Description
  - Markdown body (rendered with syntax highlighting and XSS protection)
  - Acceptance criteria as checklist
  - Template-specific metadata (if present)
  - Created and updated timestamps
  - Task reference (if linked - future)
- [ ] Action buttons in modal footer:
  - Edit (opens edit form)
  - Mark Ready (if draft)
  - Start (if ready - disabled for now)
  - Cancel (if in progress)
  - Delete (with confirmation)
- [ ] **Markdown rendering with XSS protection:**
  - Use `rehype-sanitize` plugin to strip dangerous HTML
  - Memoize markdown rendering with `useMemo` to prevent re-renders
  - Syntax highlighting for code blocks
  - Proper heading hierarchy
  - Link formatting
  - List formatting
  - Disallow `<script>`, `<iframe>`, `<object>`, `<embed>` tags
- [ ] Close button (X) in top-right corner
- [ ] Close on Esc key press
- [ ] Close on backdrop click (optional)
- [ ] Modal overflow scrolls vertically
- [ ] Mobile responsive (full screen on mobile)
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

The work item detail modal provides complete context for a task, including rich markdown content. This is essential for understanding requirements and taking action on work items.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Modal displays complete WorkItem entity with all value objects
- **Clean Architecture**:
  - Modal is presentation component
  - Markdown rendering delegated to library
  - Actions delegate to mutation hooks
- **Clean Code**:
  - Extract sections into sub-components (Header, Body, Footer)
  - Markdown parsing separate from rendering
  - Clear action button labels
- **SOLID**:
  - **SRP**: Modal renders details, action buttons handle mutations
  - **OCP**: Easy to add new sections without changing modal structure
  - **DIP**: Modal depends on WorkItem interface and hooks

## Test Cases

```typescript
// Manual testing workflow
// 1. Click work item from list
// 2. Detail modal opens
// 3. Verify all fields display correctly
// 4. Check markdown body renders with formatting
// 5. Verify code blocks have syntax highlighting
// 6. Check acceptance criteria render as checklist
// 7. Click "Edit" - edit form opens
// 8. Close edit form - modal still open
// 9. Click "Mark Ready" - status changes to ready
// 10. Verify "Start" button disabled (tooltip explains no Task integration)
// 11. Click "Delete" - confirmation modal appears
// 12. Press Esc - modal closes
// 13. Click backdrop - modal closes
// 14. Open modal on mobile - full screen layout
// 15. Scroll long content - modal body scrolls, footer fixed
```

## Additional Notes

### Markdown Rendering with XSS Protection

**CRITICAL:** Use `MarkdownRenderer` component (see Phase 0 Task 4) for all markdown rendering.

Install `rehype-sanitize`:
```bash
cd frontend
pnpm add rehype-sanitize
```

Use the centralized `MarkdownRenderer` component:
```tsx
import { MarkdownRenderer } from '@/components/MarkdownRenderer';

// In WorkItemDetail.tsx
<MarkdownRenderer
  content={workItem.body}
  className="prose prose-sm max-w-none"
/>
```

**If not using centralized component**, implement inline:
```tsx
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { useMemo } from 'react';

// Inside component
const sanitizeSchema = useMemo(
  () => ({
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      // Allow class names for syntax highlighting
      code: [...(defaultSchema.attributes?.code || []), 'className'],
    },
    // Disallow dangerous tags
    tagNames: defaultSchema.tagNames?.filter(
      (tag) => !['iframe', 'object', 'embed', 'script'].includes(tag)
    ),
  }),
  []
);

// Memoize to prevent re-rendering on every parent render
const sanitizedContent = useMemo(() => workItem.body, [workItem.body]);

<ReactMarkdown
  remarkPlugins={[remarkGfm]}
  rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}
  components={{
    code: ({ node, inline, className, children, ...props }) => {
      return inline ? (
        <code className="bg-gray-100 px-1 rounded">{children}</code>
      ) : (
        <pre className="bg-gray-900 text-white p-4 rounded">
          <code>{children}</code>
        </pre>
      );
    },
  }}
>
  {sanitizedContent}
</ReactMarkdown>
```

### Security Measures

- **XSS Prevention:** `rehype-sanitize` strips malicious HTML tags and attributes
- **Memory Leak Prevention:** `useMemo` prevents re-rendering markdown on every parent component update
- **Dangerous Tags Blocked:** `<script>`, `<iframe>`, `<object>`, `<embed>` are filtered out
- **Safe HTML Only:** Only whitelisted HTML elements are allowed (headings, lists, links, code blocks)

### Other Notes

- Acceptance criteria rendered as checklist (read-only for now)
- Consider adding "Copy to Clipboard" button for markdown body
- Template metadata displayed conditionally based on template type
- Action buttons visibility based on status:
  - Draft: Show "Mark Ready"
  - Ready: Show "Start" (disabled), "Cancel"
  - In Progress: Show "Cancel"
  - Completed/Failed/Cancelled: Show "Edit", "Delete"

## References

- react-markdown: https://github.com/remarkjs/react-markdown
- remark-gfm: https://github.com/remarkjs/remark-gfm
- rehype-sanitize (XSS protection): https://github.com/rehypejs/rehype-sanitize
- Modal accessibility: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- **Phase 0 Task 4 (Security Hardening):** See `phase-00-operational-foundation/04-security-hardening.md` for centralized MarkdownRenderer component implementation
