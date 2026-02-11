import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as epicApi from '../../endpoints/epics';
import * as planApi from '../../endpoints/plans';
import * as workItemApi from '../../endpoints/work-items';
import type { Epic, Plan, WorkItem } from '../../types';
import { PlanStatus, WorkItemPriority, WorkItemStatus } from '../../types';
import { useDashboardPlans } from '../useDashboardPlans';

vi.mock('../../endpoints/plans');
vi.mock('../../endpoints/epics');
vi.mock('../../endpoints/work-items');

describe('useDashboardPlans', () => {
  let queryClient: QueryClient;

  function createWrapper() {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      );
    };
  }

  const mockPlans: Plan[] = [
    {
      id: '1',
      title: 'Plan 1',
      description: 'Desc 1',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T12:00:00Z'),
      createdAt: new Date('2026-02-10T12:00:00Z'),
      version: 1,
    },
    {
      id: '2',
      title: 'Plan 2',
      description: 'Desc 2',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T11:00:00Z'),
      createdAt: new Date('2026-02-10T11:00:00Z'),
      version: 1,
    },
    {
      id: '3',
      title: 'Plan 3',
      description: 'Desc 3',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T10:00:00Z'),
      createdAt: new Date('2026-02-10T10:00:00Z'),
      version: 1,
    },
    {
      id: '4',
      title: 'Plan 4',
      description: 'Desc 4',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T09:00:00Z'),
      createdAt: new Date('2026-02-10T09:00:00Z'),
      version: 1,
    },
    {
      id: '5',
      title: 'Plan 5',
      description: 'Desc 5',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T08:00:00Z'),
      createdAt: new Date('2026-02-10T08:00:00Z'),
      version: 1,
    },
    {
      id: '6',
      title: 'Plan 6 Should Not Display',
      description: 'Desc 6',
      status: PlanStatus.Active,
      updatedAt: new Date('2026-02-11T07:00:00Z'),
      createdAt: new Date('2026-02-10T07:00:00Z'),
      version: 1,
    },
  ];

  const mockEpicsForPlan1: Epic[] = [
    {
      id: 'e1',
      planId: '1',
      title: 'Epic 1',
      order: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'e2',
      planId: '1',
      title: 'Epic 2',
      order: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockWorkItemsForPlan1: WorkItem[] = [
    {
      id: 'wi1',
      planId: '1',
      title: 'Work Item 1',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Medium,
      body: 'Body 1',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'wi2',
      planId: '1',
      title: 'Work Item 2',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Medium,
      body: 'Body 2',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'wi3',
      planId: '1',
      title: 'Work Item 3',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.Medium,
      body: 'Body 3',
      acceptanceCriteria: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  it('fetches plans and calculates stats correctly', async () => {
    vi.mocked(planApi.getAllPlans).mockResolvedValue(mockPlans.slice(0, 2));
    vi.mocked(epicApi.getEpicsByPlanId).mockImplementation(async (planId) => {
      if (planId === '1') return mockEpicsForPlan1;
      return [];
    });
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockImplementation(
      async (planId) => {
        if (planId === '1') return mockWorkItemsForPlan1;
        return [];
      },
    );

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toHaveLength(2);
    expect(result.current.data[0]).toEqual({
      plan: mockPlans[0],
      epicCount: 2,
      workItemCount: 3,
      completedWorkItemCount: 2,
    });
  });

  it('sorts plans by most recently updated', async () => {
    const plan0 = mockPlans[0];
    const plan1 = mockPlans[1];
    const plan2 = mockPlans[2];
    if (!plan0 || !plan1 || !plan2) throw new Error('Test setup error');

    vi.mocked(planApi.getAllPlans).mockResolvedValue([plan2, plan0, plan1]);
    vi.mocked(epicApi.getEpicsByPlanId).mockResolvedValue([]);
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockResolvedValue([]);

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toHaveLength(3);
    expect(result.current.data[0]?.plan.id).toBe('1');
    expect(result.current.data[1]?.plan.id).toBe('2');
    expect(result.current.data[2]?.plan.id).toBe('3');
  });

  it('limits results to 5 plans', async () => {
    vi.mocked(planApi.getAllPlans).mockResolvedValue(mockPlans);
    vi.mocked(epicApi.getEpicsByPlanId).mockResolvedValue([]);
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockResolvedValue([]);

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toHaveLength(5);
    const planIds = result.current.data.map((p) => p.plan.id);
    expect(planIds).not.toContain('6');
  });

  it('returns empty array when no plans exist', async () => {
    vi.mocked(planApi.getAllPlans).mockResolvedValue([]);

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data).toEqual([]);
    expect(result.current.isError).toBe(false);
  });

  it('handles API error gracefully', async () => {
    vi.mocked(planApi.getAllPlans).mockRejectedValue(new Error('API Error'));

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isError).toBe(true);
    expect(result.current.data).toEqual([]);
  });

  it('calculates completed work items correctly', async () => {
    const mixedWorkItems: WorkItem[] = [
      {
        id: 'wi1',
        planId: '1',
        title: 'WI 1',
        status: WorkItemStatus.Completed,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi2',
        planId: '1',
        title: 'WI 2',
        status: WorkItemStatus.InProgress,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi3',
        planId: '1',
        title: 'WI 3',
        status: WorkItemStatus.Completed,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi4',
        planId: '1',
        title: 'WI 4',
        status: WorkItemStatus.Blocked,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const plan0 = mockPlans[0];
    if (!plan0) throw new Error('Test setup error');

    vi.mocked(planApi.getAllPlans).mockResolvedValue([plan0]);
    vi.mocked(epicApi.getEpicsByPlanId).mockResolvedValue([]);
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockResolvedValue(
      mixedWorkItems,
    );

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data[0]?.workItemCount).toBe(4);
    expect(result.current.data[0]?.completedWorkItemCount).toBe(2);
  });

  it('handles plans with zero epics and work items', async () => {
    const plan0 = mockPlans[0];
    if (!plan0) throw new Error('Test setup error');

    vi.mocked(planApi.getAllPlans).mockResolvedValue([plan0]);
    vi.mocked(epicApi.getEpicsByPlanId).mockResolvedValue([]);
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockResolvedValue([]);

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.data[0]).toEqual({
      plan: mockPlans[0],
      epicCount: 0,
      workItemCount: 0,
      completedWorkItemCount: 0,
    });
  });

  it('fetches epics and work items in parallel for each plan', async () => {
    vi.mocked(planApi.getAllPlans).mockResolvedValue(mockPlans.slice(0, 3));
    vi.mocked(epicApi.getEpicsByPlanId).mockResolvedValue([]);
    vi.mocked(workItemApi.getWorkItemsByPlanId).mockResolvedValue([]);

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(epicApi.getEpicsByPlanId).toHaveBeenCalledTimes(3);
    expect(workItemApi.getWorkItemsByPlanId).toHaveBeenCalledTimes(3);
  });

  it('returns isLoading true initially', () => {
    vi.mocked(planApi.getAllPlans).mockReturnValue(
      new Promise(() => {
        // Never resolves
      }),
    );

    const { result } = renderHook(() => useDashboardPlans(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toEqual([]);
  });
});
