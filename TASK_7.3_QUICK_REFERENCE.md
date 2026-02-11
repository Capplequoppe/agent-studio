# Task 7.3: Conflict Resolution UI - Quick Reference

## ✅ Status: COMPLETE

**Test Results:** 33/33 passing
**TypeScript:** No errors
**Biome Lint:** Clean

---

## Component Tree

```
ConflictResolutionModal (modal orchestration)
├── Modal (ui wrapper)
├── Bulk action buttons
│   ├── Resolve All as Local
│   └── Resolve All as Remote
├── Conflict list (scrollable)
│   └── ConflictItem × N (expandable)
│       ├── Conflict summary (entity type, title, field)
│       ├── ConflictDiff (side-by-side comparison)
│       │   ├── Local value (blue background)
│       │   └── Remote value (green background)
│       └── Resolution options
│           ├── Keep Local (radio)
│           └── Use Remote (radio)
└── Footer actions
    ├── Cancel button
    └── Resolve Selected button
```

---

## Data Flow

1. **Trigger**: User clicks "Pull" or "Sync" in SyncActions
2. **Detection**: API returns `SyncResult` with `conflictList`
3. **Display**: SyncActions opens ConflictResolutionModal
4. **Resolution**: User selects local/remote for each conflict
5. **Submission**: Modal calls `POST /api/plans/:id/sync/resolve`
6. **Success**: Queries invalidated, modal closes, toast shown
7. **Error**: Toast shown, modal stays open for retry

---

## Key Files

### Types
- `frontend/src/api/types/sync.ts` - SyncConflict, ConflictResolution, etc.

### Components
- `frontend/src/components/planning/ConflictResolutionModal.tsx` - Main modal
- `frontend/src/components/planning/ConflictItem.tsx` - Individual conflict
- `frontend/src/components/planning/ConflictDiff.tsx` - Side-by-side diff

### Tests
- `frontend/src/components/planning/__tests__/ConflictResolutionModal.test.tsx` (14 tests)
- `frontend/src/components/planning/__tests__/ConflictItem.test.tsx` (11 tests)
- `frontend/src/components/planning/__tests__/ConflictDiff.test.tsx` (8 tests)

### Integration
- `frontend/src/api/endpoints/sync.ts` - resolveConflicts() endpoint
- `frontend/src/api/hooks/useSync.ts` - useResolveConflicts() hook
- `frontend/src/components/planning/SyncActions.tsx` - Modal trigger

---

## API Contract

**Endpoint:** `POST /api/plans/:id/sync/resolve`

**Request:**
```typescript
{
  resolutions: {
    [entityId: string]: 'local' | 'remote'
  }
}
```

**Response:**
```typescript
{
  resolved: number,  // Count of successfully resolved conflicts
  failed: number     // Count of failures
}
```

---

## Usage Example

```tsx
import { ConflictResolutionModal } from './ConflictResolutionModal';
import type { SyncConflict } from '../../api/types/sync';

const conflicts: SyncConflict[] = [
  {
    entityType: 'epic',
    entityId: 'epic-123',
    entityTitle: 'Authentication',
    field: 'title',
    localValue: 'Auth v1',
    remoteValue: 'Auth v2',
  },
];

<ConflictResolutionModal
  planId="plan-456"
  conflicts={conflicts}
  isOpen={true}
  onClose={() => setIsOpen(false)}
  onResolve={() => {
    setIsOpen(false);
    // Refresh data
  }}
/>
```

---

## State Management

### Modal Internal State
```typescript
const [resolutions, setResolutions] = useState<Map<string, ConflictResolution>>(new Map());
```
- Key format: `${entityId}-${field}`
- Tracks user selections per conflict

### Parent State (SyncActions)
```typescript
const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);
```

---

## Testing Strategy

### Unit Tests
- Component rendering with various prop combinations
- User interactions (click, expand, select)
- State changes (bulk actions, individual selections)
- API call verification with mock data

### Integration Tests
- Modal opens when conflicts detected
- Resolution submission with correct payload
- Success/error handling flows
- Query invalidation after resolution

---

## Responsive Design

**Desktop (≥768px):**
- Side-by-side diff layout (2 columns)
- Wide modal (xl size)

**Mobile (<768px):**
- Stacked diff layout (1 column)
- Full-width modal
- Touch-friendly buttons

---

## Accessibility

- ✅ Keyboard navigation (Tab, Space, Enter)
- ✅ ARIA labels for icons and states
- ✅ Focus management (Modal component)
- ✅ Screen reader friendly labels
- ✅ Semantic HTML (radio groups, buttons)

---

## Error Handling

| Scenario | Behavior |
|----------|----------|
| API error | Toast error, modal stays open |
| Network failure | Toast error, retry available |
| Partial resolution | Success count shown in toast |
| Missing data | Graceful null checks, no crashes |

---

## Performance

- **Lazy rendering**: Only expanded conflicts show diffs
- **Map-based state**: O(1) resolution updates
- **Scrollable list**: Max height prevents layout issues
- **Efficient re-renders**: Proper React key usage

---

## Future Enhancements

1. **Word-level diff**: Install `diff` library for highlighting
2. **Auto-resolution**: Configurable rules per field
3. **Conflict history**: Show change timestamps
4. **Batch operations**: Resolve by entity type
5. **Preview mode**: Show merged result before applying

---

## Common Issues & Solutions

### Issue: Modal doesn't open
**Solution:** Check that `conflictList` is present in sync result

### Issue: Resolve button stays disabled
**Solution:** Ensure all conflicts have a resolution selected

### Issue: API call fails
**Solution:** Verify backend `/sync/resolve` endpoint is implemented

### Issue: Conflicts persist after resolution
**Solution:** Ensure query invalidation runs after success

---

## Pattern Used

**Template Adapter Pattern** (from Phase 7):
- Conflicts abstracted as generic field changes
- Supports any entity type (epic, work_item)
- Extensible to new conflict types

**State Machine Pattern**:
- Initial: No selections (button disabled)
- Partial: Some selections (button disabled)
- Complete: All selections (button enabled)
- Loading: API call in progress (buttons disabled)
- Error: Call failed (buttons enabled for retry)

---

## Verification Commands

```bash
# Type check
pnpm typecheck

# Lint
pnpm lint

# Run tests
pnpm test -- src/components/planning/__tests__/Conflict*.test.tsx

# Run specific test
pnpm test -- ConflictResolutionModal.test.tsx

# Watch mode
pnpm test:watch -- ConflictItem.test.tsx
```

---

## Related Tasks

- **Task 7.1**: Sync Configuration UI (remote provider setup)
- **Task 7.2**: Publish/Pull UI (triggers conflict detection)
- **Task 7.4**: Markdown Import (next in Phase 7)

---

## Documentation

Full implementation details: `/home/capplequoppe/Desktop/testAgent/TASK_7.3_SUMMARY.md`

Task specification: `/home/capplequoppe/Desktop/testAgent/execution-plans/planning-ui/phase-07-sync-import-export/03-conflict-resolution.md`
