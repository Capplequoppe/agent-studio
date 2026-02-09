# Task 3.4: Nested Epics Hierarchy View

## Description

Implement hierarchical tree view for nested epics with expand/collapse controls. Display parent-child relationships visually with indentation and connection lines.

## Acceptance Criteria

### Functional Requirements
- [ ] Create `frontend/src/components/planning/EpicHierarchy.tsx`
- [ ] Display epics as tree structure:
  - Root epics at top level
  - Child epics indented under parents
  - Visual connection lines between parent and children
- [ ] Expand/collapse controls for parent epics (chevron icon)
- [ ] Expand/collapse state persists in localStorage
- [ ] "Expand All" / "Collapse All" buttons
- [ ] Show epic depth level (1, 2, 3...)
- [ ] Limit nesting depth to 3 levels (warn if exceeding)
- [ ] Drag-and-drop to change parent (move epic between branches)
- [ ] Highlight epic hierarchy on hover
- [ ] Empty state for epics without hierarchy
- [ ] Mobile responsive (simplified view without lines)

### Security Requirements (Phase 0.4)
- [ ] Epic titles sanitized in tree view (prevent XSS)
- [ ] Validate parent-child relationships on server-side

### Accessibility Requirements (WCAG 2.1 AA)
- [ ] Tree view implements WAI-ARIA tree pattern
- [ ] Keyboard navigation: Arrow keys, Home, End
- [ ] Expand/collapse with Enter/Space keys
- [ ] Screen reader announces tree structure and depth
- [ ] Focus management when expanding/collapsing
- [ ] aria-expanded on parent epics
- [ ] aria-level on tree items (depth)
- [ ] aria-setsize and aria-posinset for list context

### Testing Requirements (Phase 0.6)
- [ ] Unit tests with React Testing Library:
  - Builds tree structure from flat epic list
  - Expands/collapses parent epics
  - Persists expansion state
  - Prevents nesting beyond max depth
  - Drag-and-drop changes parent
  - Keyboard navigation works
- [ ] Test coverage ≥ 60%
- [ ] No TypeScript errors (`pnpm typecheck`)
- [ ] No linting errors (`pnpm lint`)

### Observability (Phase 0.3)
- [ ] Track hierarchy depth distribution
- [ ] Monitor performance for deep trees (100+ epics)

## How It Contributes to the Overall Execution Plan

Nested epics allow users to break down complex phases into sub-phases, providing better organization for large execution plans. The hierarchy view makes these relationships clear and navigable.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: Hierarchy represents Epic aggregate composition within Plan
- **Clean Architecture**:
  - Component is pure presentation (tree rendering)
  - Hierarchy computation can be utility function
  - State management via React hooks
- **Clean Code**:
  - Recursive rendering for nested structure
  - Extract tree node as separate component
  - Clear naming: `buildEpicTree`, not `getHierarchy`
- **SOLID**:
  - **SRP**: Component renders tree, utility builds tree structure
  - **OCP**: Easy to add tree features without changing core rendering
  - **DIP**: Component depends on Epic interface

## Test Cases

```typescript
// Manual testing workflow
// 1. Create root epic A
// 2. Create child epic B with parent A
// 3. Create child epic C with parent B (grandchild of A)
// 4. Navigate to hierarchy view
// 5. Verify tree structure: A > B > C
// 6. Verify indentation and connection lines
// 7. Click expand control on A - children collapse
// 8. Click again - children expand
// 9. Click "Collapse All" - all epics collapse to roots
// 10. Click "Expand All" - all branches expand
// 11. Refresh page - expansion state persists
// 12. Drag epic B from under A to root level
// 13. Verify B becomes root epic (parentEpicRef = null)
// 14. Try to create epic at depth 4 - warning shown
// 15. Hover epic A - entire subtree highlights
```

## Additional Notes

### Implementation Details
- Build tree structure from flat epic list:
  ```typescript
  function buildEpicTree(epics: Epic[]): EpicNode[] {
    const epicMap = new Map<string, EpicNode>();
    const roots: EpicNode[] = [];

    // Create nodes
    epics.forEach(epic => {
      epicMap.set(epic.id, { epic, children: [], depth: 0 });
    });

    // Build tree and calculate depth
    epics.forEach(epic => {
      const node = epicMap.get(epic.id)!;
      if (epic.parentEpicRef) {
        const parent = epicMap.get(epic.parentEpicRef);
        if (parent) {
          node.depth = parent.depth + 1;
          parent.children.push(node);
        }
      } else {
        roots.push(node);
      }
    });

    return roots;
  }
  ```
- Expansion state stored as Set of expanded epic IDs in localStorage:
  ```typescript
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('epic-tree-expanded');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  useEffect(() => {
    localStorage.setItem('epic-tree-expanded', JSON.stringify([...expanded]));
  }, [expanded]);
  ```
- Connection lines using CSS borders or SVG
- Consider tree virtualization for 100+ epics (react-window-tree)
- Alternative views: breadcrumb trail, nested accordions

### Accessibility - WAI-ARIA Tree Pattern (WCAG 2.1 AA)
```tsx
function EpicTreeNode({ node, depth, expanded, onToggle }: EpicTreeNodeProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expanded.has(node.epic.id);

  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-level={depth + 1}
      aria-setsize={node.parent?.children.length}
      aria-posinset={node.indexInParent + 1}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          hasChildren && onToggle(node.epic.id);
        } else if (e.key === 'ArrowRight' && hasChildren && !isExpanded) {
          onToggle(node.epic.id);
        } else if (e.key === 'ArrowLeft' && hasChildren && isExpanded) {
          onToggle(node.epic.id);
        }
      }}
    >
      {hasChildren && (
        <button
          aria-label={isExpanded ? 'Collapse' : 'Expand'}
          onClick={() => onToggle(node.epic.id)}
        >
          <ChevronIcon aria-hidden="true" />
        </button>
      )}
      <span>{node.epic.title}</span>

      {hasChildren && isExpanded && (
        <ul role="group">
          {node.children.map((child) => (
            <EpicTreeNode key={child.epic.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

function EpicHierarchy({ epics }: EpicHierarchyProps) {
  const tree = buildEpicTree(epics);

  return (
    <ul role="tree" aria-label="Epic hierarchy">
      {tree.map((node) => (
        <EpicTreeNode key={node.epic.id} node={node} depth={0} />
      ))}
    </ul>
  );
}
```

### Keyboard Navigation
- **Arrow Right**: Expand focused node (if collapsed parent)
- **Arrow Left**: Collapse focused node (if expanded parent)
- **Arrow Down**: Move focus to next node
- **Arrow Up**: Move focus to previous node
- **Home**: Move focus to first node
- **End**: Move focus to last node
- **Enter/Space**: Toggle expand/collapse

### Security (Phase 0.4)
- Sanitize epic titles in tree:
  ```typescript
  import DOMPurify from 'dompurify';
  const sanitizedTitle = DOMPurify.sanitize(epic.title, { ALLOWED_TAGS: [] });
  ```

### Error Handling
- Prevent circular references:
  ```typescript
  function hasCircularReference(epicId: string, newParentId: string, epics: Epic[]): boolean {
    let current = newParentId;
    const visited = new Set<string>();

    while (current) {
      if (current === epicId) return true;
      if (visited.has(current)) return true; // Already checked
      visited.add(current);

      const parent = epics.find(e => e.id === current);
      current = parent?.parentEpicRef || '';
    }

    return false;
  }
  ```

### Performance
- For 100+ epics, use virtualization:
  ```typescript
  import { VariableSizeTree } from 'react-vtree';
  ```
- CSS connection lines (lighter than SVG):
  ```css
  .tree-node::before {
    content: '';
    position: absolute;
    left: -20px;
    top: 0;
    height: 100%;
    border-left: 1px solid #ccc;
  }
  ```

## References

- Tree view patterns: https://www.w3.org/WAI/ARIA/apg/patterns/treeview/
- CSS tree lines: https://iamkate.com/code/tree-views/
