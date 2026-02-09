# Task 4.6: Task Integration (OPTIONAL)

## Status
Optional - Decision Dependent

## Description

Implement bridge to Task domain to enable "Start Work" functionality. This allows users to create a Task entity when starting a work item, providing proper workflow tracking and agent session management.

**DECISION POINT:** This task is **OPTIONAL**. Only implement if:
- Backend Task domain is implemented and stable
- Task-based workflow is a core product feature
- You chose **Option C** in Task 4.4 decision matrix

**ALTERNATIVE:** If not implementing, choose Option A (disabled button) or Option B (hide button) in Task 4.4.

## Acceptance Criteria

### If Implementing Task Integration:

- [ ] Create `frontend/src/api/tasks.ts` - API client for Task endpoints
- [ ] Create `frontend/src/hooks/useTasks.ts` - React Query hooks for Task CRUD
- [ ] Create `frontend/src/types/task.ts` - Task domain types
- [ ] Update `useStartWorkItem()` hook to:
  - Create Task entity via POST `/api/tasks`
  - Link Task to WorkItem via `taskRef` field
  - Transition WorkItem status to `in_progress`
  - Handle errors (rollback if Task creation fails)
- [ ] Update WorkItemDetail modal to display Task link if present
- [ ] Add "View Task" button when `workItem.taskRef` is populated
- [ ] Update WorkItemActions to enable "Start" button
- [ ] Success notification includes link to Task
- [ ] Error handling: if Task creation fails, WorkItem remains `ready`
- [ ] No TypeScript errors (`pnpm typecheck`)

### If NOT Implementing (Alternative):

- [ ] Document decision in Phase 4 README
- [ ] Update Task 4.4 to use Option A (disabled button) or Option B (hide button)
- [ ] Add TODO comment in code: `// TODO: Implement Task integration (Task 4.6)`
- [ ] Update user documentation to explain manual status transition

## How It Contributes to the Overall Execution Plan

Task integration bridges the Planning and Task bounded contexts, enabling:
- Automatic Task creation when starting work
- Bidirectional links between WorkItems and Tasks
- Agent session management tied to work items
- Workflow tracking across both domains

**If not implemented:** Users can still use the Planning UI, but must manually change status from `ready` → `in_progress` via the Edit form.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### DDD
- **Anti-Corruption Layer:** API client transforms Task DTOs to domain models
- **Cross-Context Bridge:** Planning context communicates with Task context via shared kernel (TaskRef)
- **Aggregate Consistency:** WorkItem.taskRef is value object referencing Task aggregate

### Clean Architecture
- **Dependency Rule:** Frontend depends on API contracts, not backend implementation
- **Interface Adapters:** API client is adapter layer between UI and backend
- **Use Cases:** `startWorkItem` use case orchestrates Task creation + WorkItem transition

### Clean Code
- **Descriptive Names:** `createTaskForWorkItem()`, not `createTask()`
- **Error Handling:** Explicit error types for Task creation failures
- **Single Level of Abstraction:** Hook handles orchestration, API client handles HTTP

### SOLID Principles
- **SRP:** Task API client only handles Task HTTP requests
- **OCP:** Easy to add new Task operations without changing existing hooks
- **LSP:** Task types implement shared TaskRef interface
- **ISP:** Separate hooks for different Task operations
- **DIP:** Components depend on hook interfaces, not API implementation

## Implementation Steps

### 1. Define Task Types

Create `frontend/src/types/task.ts`:

```typescript
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  workItemRef?: string; // Reference back to WorkItem
  agentId?: string;
  sessionId?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
}

export interface CreateTaskDto {
  title: string;
  description: string;
  workItemRef?: string;
  agentId?: string;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  workItemRef?: string;
  agentId?: string;
  sessionId?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
}
```

### 2. Create Task API Client

Create `frontend/src/api/tasks.ts`:

```typescript
import { apiClient } from './client';
import type { Task, CreateTaskDto, TaskResponse } from '@/types/task';

export const tasksApi = {
  create: async (data: CreateTaskDto): Promise<Task> => {
    const response = await apiClient.post<TaskResponse>('/tasks', data);
    return transformTaskResponse(response);
  },

  getById: async (id: string): Promise<Task> => {
    const response = await apiClient.get<TaskResponse>(`/tasks/${id}`);
    return transformTaskResponse(response);
  },

  getByWorkItem: async (workItemId: string): Promise<Task | null> => {
    try {
      const response = await apiClient.get<TaskResponse>(`/work-items/${workItemId}/task`);
      return transformTaskResponse(response);
    } catch (error) {
      if (error.status === 404) return null;
      throw error;
    }
  },
};

function transformTaskResponse(dto: TaskResponse): Task {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    status: dto.status,
    workItemRef: dto.workItemRef,
    agentId: dto.agentId,
    sessionId: dto.sessionId,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    startedAt: dto.startedAt,
    completedAt: dto.completedAt,
  };
}
```

### 3. Create Task Hooks

Create `frontend/src/hooks/useTasks.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/api/tasks';
import type { CreateTaskDto } from '@/types/task';

export function useTask(id: string) {
  return useQuery({
    queryKey: ['tasks', id],
    queryFn: () => tasksApi.getById(id),
    enabled: !!id,
  });
}

export function useWorkItemTask(workItemId: string) {
  return useQuery({
    queryKey: ['work-items', workItemId, 'task'],
    queryFn: () => tasksApi.getByWorkItem(workItemId),
    enabled: !!workItemId,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateTaskDto) => tasksApi.create(data),
    onSuccess: (task) => {
      // Invalidate work item query to get updated taskRef
      if (task.workItemRef) {
        queryClient.invalidateQueries(['work-items', task.workItemRef, 'task']);
      }
    },
  });
}
```

### 4. Update Start Work Item Hook

Update `frontend/src/hooks/useWorkItems.ts`:

```typescript
export function useStartWorkItem() {
  const queryClient = useQueryClient();
  const createTask = useCreateTask();

  return useMutation({
    mutationFn: async ({ planId, workItemId, agentId }: {
      planId: string;
      workItemId: string;
      agentId?: string;
    }) => {
      // 1. Get work item details
      const plan = queryClient.getQueryData<Plan>(['plans', planId]);
      const workItem = plan?.workItems.find(wi => wi.id === workItemId);
      if (!workItem) throw new Error('Work item not found');

      // 2. Create Task entity
      const task = await createTask.mutateAsync({
        title: workItem.title,
        description: workItem.description,
        workItemRef: workItemId,
        agentId,
      });

      // 3. Update work item status with taskRef
      await workItemsApi.update(planId, workItemId, {
        status: 'in_progress',
        taskRef: task.id,
      });

      return { task, workItem };
    },
    onMutate: async ({ planId, workItemId }) => {
      await queryClient.cancelQueries(['plans', planId]);
      const previousPlan = queryClient.getQueryData(['plans', planId]);

      // Optimistic update
      queryClient.setQueryData(['plans', planId], (old: Plan) => ({
        ...old,
        workItems: old.workItems.map(wi =>
          wi.id === workItemId ? { ...wi, status: 'in_progress' } : wi
        ),
      }));

      return { previousPlan };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousPlan) {
        queryClient.setQueryData(['plans', variables.planId], context.previousPlan);
      }
      toast.error('Failed to start work item');
    },
    onSuccess: ({ task }) => {
      toast.success(
        <div>
          Work started! <a href={`/tasks/${task.id}`} className="underline">View Task</a>
        </div>
      );
    },
  });
}
```

### 5. Update WorkItemActions Component

Update `frontend/src/components/planning/WorkItemActions.tsx`:

```typescript
export function WorkItemActions({ workItem, planId }: Props) {
  const startWorkItem = useStartWorkItem();

  const handleStart = () => {
    // Option: Show agent selection modal before starting
    // For MVP: Use default agent or no agent
    startWorkItem.mutate({
      planId,
      workItemId: workItem.id,
      agentId: undefined, // Or select from modal
    });
  };

  return (
    <div className="flex gap-2">
      {workItem.status === 'draft' && (
        <Button onClick={handleMarkReady}>Mark Ready</Button>
      )}

      {workItem.status === 'ready' && (
        <Button
          onClick={handleStart}
          disabled={startWorkItem.isPending}
          // Remove disabled={true} from Task 4.4 implementation
        >
          {startWorkItem.isPending ? 'Starting...' : 'Start Work'}
        </Button>
      )}

      {/* Other actions... */}
    </div>
  );
}
```

### 6. Update WorkItemDetail Modal

Update `frontend/src/components/planning/WorkItemDetail.tsx`:

```typescript
export function WorkItemDetail({ workItem, planId }: Props) {
  const { data: task } = useWorkItemTask(workItem.id);

  return (
    <Modal>
      {/* Header, status badges, etc. */}

      {/* Show Task link if present */}
      {task && (
        <div className="bg-blue-50 p-4 rounded">
          <p className="text-sm text-blue-800">
            <strong>Linked Task:</strong>{' '}
            <a href={`/tasks/${task.id}`} className="underline">
              {task.title}
            </a>
          </p>
          <p className="text-xs text-blue-600">
            Status: {task.status} | Started: {formatDate(task.startedAt)}
          </p>
        </div>
      )}

      {/* Body, acceptance criteria, etc. */}
    </Modal>
  );
}
```

## Test Cases

### If Implementing Task Integration:

```typescript
// Manual testing workflow
// 1. Create work item with status "draft"
// 2. Mark work item as ready (status → ready)
// 3. Click "Start Work" button
// 4. Verify Task entity is created (check network tab: POST /api/tasks)
// 5. Verify work item status transitions to in_progress
// 6. Verify taskRef field is populated on work item
// 7. Verify "View Task" link appears in work item detail
// 8. Click "View Task" - navigates to /tasks/:id
// 9. Simulate Task creation failure (kill backend)
// 10. Click "Start Work" - error toast appears
// 11. Verify work item status rolls back to "ready"
// 12. Verify no orphaned Task entity created
```

### If NOT Implementing:

```typescript
// Verify alternative approach works:
// 1. Create work item with status "draft"
// 2. Mark work item as ready (status → ready)
// 3. Verify "Start" button is either:
//    - Option A: Disabled with tooltip explaining no Task integration
//    - Option B: Hidden (not rendered)
// 4. Click "Edit" on work item
// 5. Change status to "In Progress" via dropdown
// 6. Submit form - status updates
// 7. Verify taskRef field remains empty
```

## Additional Notes

### Backend Requirements

**This task requires backend endpoints:**

```
POST   /api/tasks                  # Create Task
GET    /api/tasks/:id              # Get Task by ID
GET    /api/work-items/:id/task    # Get Task linked to WorkItem
```

**If backend is not ready:**
- Use mocked API responses for development
- Document backend requirements in API contract
- Defer Task integration to post-MVP

### Agent Selection

For full functionality, consider adding agent selection modal:
- Show list of available agents
- Allow user to select agent before starting work
- Create Task with selected `agentId`

For MVP, start without agent selection (pass `agentId: undefined`).

### Error Handling

**Possible errors:**
- **Task creation fails:** Rollback WorkItem status, show error notification
- **WorkItem update fails:** Delete orphaned Task, show error notification
- **Network timeout:** Retry with exponential backoff

**Rollback strategy:**
- If Task creation succeeds but WorkItem update fails, delete Task via DELETE `/api/tasks/:id`
- Use transaction pattern if backend supports atomic operations

### Future Enhancements

- Bulk start: Select multiple work items and start all at once
- Task templates: Pre-fill Task fields based on WorkItem metadata
- Progress tracking: Sync Task completion back to WorkItem
- Task reassignment: Change agent assigned to Task

## References

- **Task Domain:** Backend documentation for Task aggregate
- **Anti-Corruption Layer:** Phase 1 Task 1 (TypeScript Types with transformation layer)
- **React Query Mutations:** https://tanstack.com/query/latest/docs/react/guides/mutations
- **Toast Notifications:** https://react-hot-toast.com/docs
