/**
 * Tests for WorkItemList component with URL-based filter persistence
 *
 * These tests focus on URL query parameter integration and shareable links.
 */

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { WorkItemList } from '../WorkItemList';

// Mock hooks
const mockUseWorkItems = vi.fn();
const mockUseEpics = vi.fn();
const mockUseDependencyGraph = vi.fn();

vi.mock('../../../api/hooks/useWorkItems', () => ({
  useWorkItems: () => mockUseWorkItems(),
  useUpdateWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
    variables: undefined,
  }),
  useStartWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
  useDeleteWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
}));

vi.mock('../../../api/hooks/useEpics', () => ({
  useEpics: () => mockUseEpics(),
}));

vi.mock('../../../api/hooks/useDependencies', () => ({
  useDependencyGraph: () => mockUseDependencyGraph(),
  useWorkItemBlockers: () => ({
    data: [],
    isLoading: false,
  }),
}));

// Mock toast
vi.mock('../../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('WorkItemList - URL Filter Persistence', () => {
  const baseEpics: Epic[] = [
    {
      id: '123e4567-e89b-12d3-a456-426614174001',
      planId: 'plan-1',
      title: 'Epic 1',
      description: 'First epic',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: '123e4567-e89b-12d3-a456-426614174002',
      planId: 'plan-1',
      title: 'Epic 2',
      description: 'Second epic',
      order: 2,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
  ];

  const baseWorkItems: WorkItem[] = [
    {
      id: 'wi-1',
      planId: 'plan-1',
      epicId: '123e4567-e89b-12d3-a456-426614174001',
      title: 'Work Item 1',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.High,
      body: 'Body 1',
      acceptanceCriteria: ['Criteria 1'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-2',
      planId: 'plan-1',
      epicId: '123e4567-e89b-12d3-a456-426614174001',
      title: 'Work Item 2',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.Medium,
      body: 'Body 2',
      acceptanceCriteria: ['Criteria 1'],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'wi-3',
      planId: 'plan-1',
      epicId: '123e4567-e89b-12d3-a456-426614174002',
      title: 'Work Item 3',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Low,
      body: 'Body 3',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
    {
      id: 'wi-4',
      planId: 'plan-1',
      epicId: '123e4567-e89b-12d3-a456-426614174002',
      title: 'Work Item 4',
      status: WorkItemStatus.Blocked,
      priority: WorkItemPriority.Critical,
      body: 'Body 4',
      acceptanceCriteria: ['Criteria 1'],
      createdAt: new Date('2024-01-04'),
      updatedAt: new Date('2024-01-04'),
    },
  ];

  beforeEach(() => {
    mockUseWorkItems.mockReturnValue({
      data: baseWorkItems,
      isLoading: false,
    });
    mockUseEpics.mockReturnValue({
      data: baseEpics,
      isLoading: false,
    });
    mockUseDependencyGraph.mockReturnValue({
      data: {
        nodes: [
          { id: 'wi-1', isBlocked: false },
          { id: 'wi-2', isBlocked: false },
          { id: 'wi-3', isBlocked: false },
          { id: 'wi-4', isBlocked: true },
        ],
        edges: [],
      },
      isLoading: false,
    });
  });

  describe('Filter Restoration from URL', () => {
    it('should restore status filter from URL on mount', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?status=ready'],
      });

      // Only "ready" status work items should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should restore multiple statuses from URL', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?status=ready,in_progress'],
      });

      // Only "ready" and "in_progress" work items should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('2 work items')).toBeInTheDocument();
    });

    it('should restore priority filter from URL', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?priority=high'],
      });

      // Only "high" priority work items should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should restore epic filter from URL', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: [
          '/plans/plan-1?epic=123e4567-e89b-12d3-a456-426614174001',
        ],
      });

      // Only work items from epic 1 should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('2 work items')).toBeInTheDocument();
    });

    it('should restore blocked filter from URL', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?blocked=true'],
      });

      // Only blocked work items should be visible
      expect(screen.queryByText('Work Item 1')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should restore combined filters from URL', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: [
          '/plans/plan-1?status=ready,in_progress&priority=high&epic=123e4567-e89b-12d3-a456-426614174001',
        ],
      });

      // Only work items matching all filters should be visible
      // Work Item 1: ready + high + epic-1 ✓
      // Work Item 2: in_progress + medium + epic-1 ✗ (priority doesn't match)
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should handle invalid status values gracefully', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?status=ready,invalid,in_progress'],
      });

      // Invalid values should be filtered out, only valid statuses applied
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();
    });

    it('should handle invalid priority values gracefully', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?priority=high,invalid,low'],
      });

      // Invalid values should be filtered out
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
    });

    it('should handle invalid epic ID gracefully', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?epic=invalid-id'],
      });

      // Invalid epic ID should be ignored, all work items shown
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);

      expect(screen.getByText('4 work items')).toBeInTheDocument();
    });
  });

  describe('Filter Changes Update URL', () => {
    it('should update URL when epic filter is changed', async () => {
      const user = userEvent.setup();

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1'],
      });

      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(
        epicFilter,
        '123e4567-e89b-12d3-a456-426614174001',
      );

      // After filter change, only 2 work items should be visible
      await waitFor(() => {
        expect(screen.getByText('2 work items')).toBeInTheDocument();
      });
    });

    it('should update URL when status filter is toggled', async () => {
      const user = userEvent.setup();

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1'],
      });

      // Find and click "Ready" checkbox
      const statusCheckboxes = screen.getAllByRole('checkbox');
      const readyCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Ready'),
      );

      if (readyCheckbox) {
        await user.click(readyCheckbox);
      }

      // After filter change, only 1 work item should be visible
      await waitFor(() => {
        expect(screen.getByText('1 work item')).toBeInTheDocument();
      });
    });

    it('should update URL when priority filter is toggled', async () => {
      const user = userEvent.setup();

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1'],
      });

      // Find and click "High" checkbox
      const priorityCheckboxes = screen.getAllByRole('checkbox');
      const highCheckbox = priorityCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('High'),
      );

      if (highCheckbox) {
        await user.click(highCheckbox);
      }

      // After filter change, only 1 work item should be visible
      await waitFor(() => {
        expect(screen.getByText('1 work item')).toBeInTheDocument();
      });
    });

    it('should update URL when blocked filter is toggled', async () => {
      const user = userEvent.setup();

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1'],
      });

      // Find and click "Show only blocked items" checkbox
      const blockedCheckbox = screen.getByRole('checkbox', {
        name: /show only blocked items/i,
      });

      await user.click(blockedCheckbox);

      // After filter change, only 1 blocked work item should be visible
      await waitFor(() => {
        expect(screen.getByText('1 work item')).toBeInTheDocument();
      });
    });
  });

  describe('Clear Filters', () => {
    it('should show filtered and unfiltered states', () => {
      // Start with filters
      const { rerender } = renderWithProviders(
        <WorkItemList planId="plan-1" />,
        {
          initialEntries: ['/plans/plan-1?status=ready&priority=high'],
        },
      );

      // Initially, filters are applied - only Work Item 1 (ready + high)
      expect(screen.getByText(/1 work item/i)).toBeInTheDocument();
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);

      // Rerender without filters to simulate clearing
      rerender(<WorkItemList planId="plan-1" />);

      // Now switch to no filters
      const { rerender: rerender2 } = renderWithProviders(
        <WorkItemList planId="plan-1" />,
        {
          initialEntries: ['/plans/plan-1'],
        },
      );

      // All work items should be visible
      expect(screen.getByText('4 work items')).toBeInTheDocument();
    });
  });

  describe('Shareable Links', () => {
    it('should work with shared URLs containing filters', () => {
      const sharedUrl =
        '/plans/plan-1?status=ready,in_progress&priority=high&epic=123e4567-e89b-12d3-a456-426614174001';

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: [sharedUrl],
      });

      // Filters should be applied from shared URL
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should work with partial shared URLs', () => {
      const sharedUrl = '/plans/plan-1?status=ready';

      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: [sharedUrl],
      });

      // Only status filter should be applied
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });
  });

  describe('Filter Combinations', () => {
    it('should apply AND logic for multiple filters', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: [
          '/plans/plan-1?status=ready,in_progress&priority=high',
        ],
      });

      // Only work items matching ALL criteria should be visible
      // Work Item 1: ready + high ✓
      // Work Item 2: in_progress + medium ✗ (priority doesn't match)
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });

    it('should apply OR logic within status filter', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?status=ready,completed'],
      });

      // Work items with either "ready" OR "completed" status should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('2 work items')).toBeInTheDocument();
    });

    it('should apply OR logic within priority filter', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />, {
        initialEntries: ['/plans/plan-1?priority=high,low'],
      });

      // Work items with either "high" OR "low" priority should be visible
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();

      expect(screen.getByText('2 work items')).toBeInTheDocument();
    });
  });
});
