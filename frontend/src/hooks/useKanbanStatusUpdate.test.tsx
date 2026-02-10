import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as workItemApi from '../api/endpoints/work-items';
import type { WorkItem } from '../api/types';
import { WorkItemPriority, WorkItemStatus } from '../api/types';
import { useKanbanStatusUpdate } from './useKanbanStatusUpdate';

// Mock API endpoint
vi.mock('../api/endpoints/work-items', () => ({
  updateWorkItem: vi.fn(),
}));

// Mock toast
vi.mock('../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('useKanbanStatusUpdate', () => {
  let queryClient: QueryClient;

  // Wrapper component for React Query
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    // Create fresh query client for each test
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    // Reset mocks
    vi.clearAllMocks();
  });

  it('successfully updates work item status', async () => {
    const planId = 'plan-123';
    const workItemId = 'wi-456';
    const newStatus = WorkItemStatus.Completed;

    // Mock API response
    const updatedWorkItem: WorkItem = {
      id: workItemId,
      planId,
      title: 'Test Work Item',
      status: newStatus,
      priority: WorkItemPriority.Medium,
      body: 'Test body',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    vi.mocked(workItemApi.updateWorkItem).mockResolvedValue(updatedWorkItem);

    // Render hook
    const { result } = renderHook(() => useKanbanStatusUpdate(planId), {
      wrapper,
    });

    // Trigger mutation
    result.current.mutate({ workItemId, status: newStatus });

    // Wait for mutation to complete
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    // Verify API was called correctly
    expect(workItemApi.updateWorkItem).toHaveBeenCalledWith(
      planId,
      workItemId,
      { status: newStatus },
    );
  });

  it('performs optimistic update before API call', async () => {
    const planId = 'plan-123';
    const workItemId = 'wi-456';
    const newStatus = WorkItemStatus.InProgress;

    // Seed query cache with initial work items
    const initialWorkItems: WorkItem[] = [
      {
        id: workItemId,
        planId,
        title: 'Test Work Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: 'Test body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    queryClient.setQueryData(['plans', planId, 'work-items'], initialWorkItems);

    // Mock API response (delayed)
    vi.mocked(workItemApi.updateWorkItem).mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              ...initialWorkItems[0],
              status: newStatus,
              updatedAt: new Date(),
            } as WorkItem);
          }, 100);
        }),
    );

    // Render hook
    const { result } = renderHook(() => useKanbanStatusUpdate(planId), {
      wrapper,
    });

    // Trigger mutation
    result.current.mutate({ workItemId, status: newStatus });

    // Check optimistic update (should happen immediately)
    await waitFor(() => {
      const cachedData = queryClient.getQueryData<WorkItem[]>([
        'plans',
        planId,
        'work-items',
      ]);
      expect(cachedData?.[0]?.status).toBe(newStatus);
    });
  });

  it('rolls back optimistic update on API error', async () => {
    const planId = 'plan-123';
    const workItemId = 'wi-456';
    const newStatus = WorkItemStatus.Completed;

    // Seed query cache with initial work items
    const initialWorkItems: WorkItem[] = [
      {
        id: workItemId,
        planId,
        title: 'Test Work Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: 'Test body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    queryClient.setQueryData(['plans', planId, 'work-items'], initialWorkItems);

    // Mock API error
    vi.mocked(workItemApi.updateWorkItem).mockRejectedValue(
      new Error('API error'),
    );

    // Render hook
    const { result } = renderHook(() => useKanbanStatusUpdate(planId), {
      wrapper,
    });

    // Trigger mutation
    result.current.mutate({ workItemId, status: newStatus });

    // Wait for mutation to fail
    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    // Check rollback (should revert to original status)
    const cachedData = queryClient.getQueryData<WorkItem[]>([
      'plans',
      planId,
      'work-items',
    ]);
    expect(cachedData?.[0]?.status).toBe(WorkItemStatus.Ready);
  });

  it('invalidates queries after successful mutation', async () => {
    const planId = 'plan-123';
    const workItemId = 'wi-456';
    const newStatus = WorkItemStatus.Completed;

    // Mock API response
    vi.mocked(workItemApi.updateWorkItem).mockResolvedValue({
      id: workItemId,
      planId,
      title: 'Test Work Item',
      status: newStatus,
      priority: WorkItemPriority.Medium,
      body: 'Test body',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as WorkItem);

    // Spy on invalidateQueries
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    // Render hook
    const { result } = renderHook(() => useKanbanStatusUpdate(planId), {
      wrapper,
    });

    // Trigger mutation
    result.current.mutate({ workItemId, status: newStatus });

    // Wait for mutation to complete
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    // Verify queries were invalidated
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plans', planId, 'work-items', workItemId],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plans', planId, 'work-items'],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plans', planId],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['plans', planId, 'unblocked-items'],
    });
  });

  it('handles multiple concurrent updates correctly', async () => {
    const planId = 'plan-123';
    const workItemId1 = 'wi-1';
    const workItemId2 = 'wi-2';

    // Mock API responses
    vi.mocked(workItemApi.updateWorkItem).mockResolvedValue({
      id: 'test',
      planId,
      title: 'Test',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Medium,
      body: 'Test',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    } as WorkItem);

    // Render hook
    const { result } = renderHook(() => useKanbanStatusUpdate(planId), {
      wrapper,
    });

    // Trigger multiple mutations
    result.current.mutate({
      workItemId: workItemId1,
      status: WorkItemStatus.Completed,
    });
    result.current.mutate({
      workItemId: workItemId2,
      status: WorkItemStatus.Blocked,
    });

    // Wait for mutations to complete
    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    // Verify both API calls were made
    expect(workItemApi.updateWorkItem).toHaveBeenCalledTimes(2);
  });
});
