# Frontend Engineer Memory - Planning UI Project

## Project Context
- React 18 + TypeScript + Vite + TanStack Query
- Strict TypeScript mode with `exactOptionalPropertyTypes: true`
- Biome for linting/formatting
- Vitest + React Testing Library for tests
- Drag-and-drop with @hello-pangea/dnd
- Mobile-first responsive design

## Key Patterns & Lessons

### Drag-and-Drop with @hello-pangea/dnd
- **DragDropContext** wraps the entire drag-drop area
- **Droppable** defines drop zones (columns in kanban)
- **Draggable** makes cards draggable
- Use `isDragDisabled` prop to disable drag during API calls
- `provided.innerRef`, `provided.draggableProps`, `provided.dragHandleProps` must all be spread on the draggable element
- `provided.placeholder` must be rendered inside Droppable to maintain layout
- DroppableProvidedProps type doesn't match React.HTMLAttributes - use `any` with eslint-disable comment

### Mobile Fallback for Touch Devices
- Use `useMediaQuery('(max-width: 767px)')` to detect mobile
- Replace drag-and-drop with status transition buttons on mobile
- Status flow rules: Draft → Ready → In Progress → Completed
- Recovery paths: Failed/Blocked → Ready, Completed → Ready
- Min touch target size: 44x44px (WCAG accessibility)
- `exactOptionalPropertyTypes: true` requires conditional prop spreading: `{...( condition && { prop })}` instead of `prop={condition ? value : undefined}`

### Custom Hooks for Kanban
- `useKanbanStatusUpdate`: Generic mutation hook that works for any work item (unlike `useUpdateWorkItem` which requires workItemId at initialization)
- Pattern: `mutate({ workItemId, status })` allows reuse across multiple work items
- Optimistic updates with rollback on error
- Toast notifications on success/error
- Invalidate multiple query keys on success

### TypeScript with exactOptionalPropertyTypes
- Cannot pass `undefined` to optional props - use conditional spreading
- Import enum as value when used in arrays/objects: `import { WorkItemStatus } from '...'` not `import type { WorkItemStatus }`
- Droppable props from DnD library need type assertion or `any`

### Status Transition Rules
- Extract status flow logic to pure functions (getNextStatus, getPreviousStatus)
- Centralize in `utils/status-transitions.ts` for reuse across components
- Use Record<WorkItemStatus, WorkItemStatus | null> for type-safe mappings

### Component Composition
- KanbanColumn accepts `renderCard` prop for custom card rendering (enables drag-and-drop integration)
- Two rendering modes: default (mobile with buttons) and custom (desktop with DnD)
- Conditional rendering based on viewport width (isMobile flag)

### Testing Drag-and-Drop
- Use vitest mocks for DnD library (complex to test integration directly)
- Focus on: handleDragEnd logic, optimistic updates, error handling
- Test mobile fallback separately from drag-and-drop

### Biome Linting
- Prefer `for...of` over `forEach` (performance)
- Use `undefined` assignment instead of `delete` operator
- No emojis in code unless explicitly requested

## Common Pitfalls
1. **Hook Rules**: Can't call hooks conditionally or inside handlers - create flexible hooks that accept dynamic parameters in mutate() instead
2. **exactOptionalPropertyTypes**: Don't pass undefined to optional props - spread conditionally or omit entirely
3. **DnD Types**: DroppableProvidedProps doesn't extend HTMLAttributes - use explicit typing or any
4. **Mobile Detection**: Use media queries, not user-agent sniffing
5. **Status Transitions**: Always check In Progress is blocked (no Task integration yet) - show helpful error message
