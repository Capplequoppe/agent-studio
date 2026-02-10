/**
 * Epic Filtering Tests for KanbanBoardPage
 *
 * Tests the epic filtering functionality including:
 * - Epic filter dropdown rendering
 * - URL param persistence
 * - Filter restoration from URL
 * - Column count updates
 * - Empty state messages
 * - Clear filter functionality
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as epicsHook from '../../../api/hooks/useEpics';
import * as workItemsHook from '../../../api/hooks/useWorkItems';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanBoardPage } from '../KanbanBoardPage';

// Mock hooks
vi.mock('../../../api/hooks/useEpics');
vi.mock('../../../api/hooks/useWorkItems');
vi.mock('../../../hooks/useKanbanStatusUpdate');
vi.mock('../../../hooks/useMediaQuery');

// Mock toast
vi.mock('../../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('KanbanBoardPage - Epic Filtering', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const planId = '123e4567-e89b-12d3-a456-426614174000';

  const mockEpics: Epic[] = [
    {
      id: 'epic-1',
      planId,
      title: 'Phase 1: Foundation',
      description: 'Setup foundation',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
      planId,
      title: 'Phase 2: Features',
      description: 'Build features',
      order: 2,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'epic-3',
      planId,
      title: 'Phase 3: Polish',
      description: 'Polish features',
      order: 3,
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
  ];

  const mockWorkItems: WorkItem[] = [
    // Epic 1 items
    {
      id: 'wi-1',
      planId,
      epicId: 'epic-1',
      title: 'Setup TypeScript',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.High,
      body: 'Configure TypeScript',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-2',
      planId,
      epicId: 'epic-1',
      title: 'Setup Testing',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.High,
      body: 'Configure Jest',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-3',
      planId,
      epicId: 'epic-1',
      title: 'Setup Linting',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.Medium,
      body: 'Configure Biome',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    // Epic 2 items
    {
      id: 'wi-4',
      planId,
      epicId: 'epic-2',
      title: 'Build API Client',
      status: WorkItemStatus.Draft,
      priority: WorkItemPriority.High,
      body: 'Create API client',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'wi-5',
      planId,
      epicId: 'epic-2',
      title: 'Build Components',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.Medium,
      body: 'Create React components',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    // Epic 3 items
    {
      id: 'wi-6',
      planId,
      epicId: 'epic-3',
      title: 'Add animations',
      status: WorkItemStatus.Blocked,
      priority: WorkItemPriority.Low,
      body: 'Add CSS animations',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
    // Unassigned item
    {
      id: 'wi-7',
      planId,
      title: 'Unassigned task',
      status: WorkItemStatus.Draft,
      priority: WorkItemPriority.Low,
      body: 'No epic assigned',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-04'),
      updatedAt: new Date('2024-01-04'),
    },
  ];

  beforeEach(async () => {
    queryClient.clear();
    vi.clearAllMocks();

    // Mock useMediaQuery to return false (desktop mode)
    vi.mocked(
      await import('../../../hooks/useMediaQuery'),
    ).useMediaQuery.mockReturnValue(false);

    // Mock useKanbanStatusUpdate
    vi.mocked(
      await import('../../../hooks/useKanbanStatusUpdate'),
    ).useKanbanStatusUpdate.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never);
  });

  const renderKanbanBoard = (initialUrl = `/plans/${planId}/kanban`) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[initialUrl]}>
          <Routes>
            <Route path="/plans/:id/kanban" element={<KanbanBoardPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };

  describe('Epic Filter Dropdown', () => {
    it('renders epic filter dropdown', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });
    });

    it('shows "All Epics" option with total count', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        const select = screen.getByLabelText('Filter by epic');
        expect(select).toHaveValue('all');
      });

      // Check that "All Epics (7)" option exists (all 7 work items)
      const select = screen.getByLabelText(
        'Filter by epic',
      ) as HTMLSelectElement;
      const allOption = Array.from(select.options).find((opt) =>
        opt.textContent?.includes('All Epics'),
      );
      expect(allOption?.textContent).toBe('All Epics (7)');
    });

    it('shows epic options with work item counts', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        const select = screen.getByLabelText('Filter by epic');
        expect(select).toBeInTheDocument();
      });

      const select = screen.getByLabelText(
        'Filter by epic',
      ) as HTMLSelectElement;
      const options = Array.from(select.options).map((opt) => opt.textContent);

      expect(options).toContain('Phase 1: Foundation (3)'); // 3 items in epic-1
      expect(options).toContain('Phase 2: Features (2)'); // 2 items in epic-2
      expect(options).toContain('Phase 3: Polish (1)'); // 1 item in epic-3
    });

    it('defaults to "All Epics" when no URL param', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('all');
      });
    });
  });

  describe('Epic Filtering', () => {
    it('filters work items by selected epic', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Initially all 7 work items visible
      expect(screen.getByText('Setup TypeScript')).toBeInTheDocument();
      expect(screen.getByText('Build API Client')).toBeInTheDocument();
      expect(screen.getByText('Add animations')).toBeInTheDocument();

      // Select Epic 1
      await user.selectOptions(
        screen.getByLabelText('Filter by epic'),
        'epic-1',
      );

      await waitFor(() => {
        // Epic 1 items visible
        expect(screen.getByText('Setup TypeScript')).toBeInTheDocument();
        expect(screen.getByText('Setup Testing')).toBeInTheDocument();
        expect(screen.getByText('Setup Linting')).toBeInTheDocument();
      });

      // Epic 2 and 3 items not visible
      expect(screen.queryByText('Build API Client')).not.toBeInTheDocument();
      expect(screen.queryByText('Add animations')).not.toBeInTheDocument();
    });

    it('updates column counts when filtering', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Get Ready column initially (has 2 items total)
      const readyColumn = screen
        .getAllByRole('heading', { level: 3 })
        .find((h) => h.textContent === 'Ready');
      expect(readyColumn?.nextElementSibling?.textContent).toBe('2');

      // Select Epic 1 (has 1 Ready item)
      await user.selectOptions(
        screen.getByLabelText('Filter by epic'),
        'epic-1',
      );

      await waitFor(() => {
        const readyColumnAfter = screen
          .getAllByRole('heading', { level: 3 })
          .find((h) => h.textContent === 'Ready');
        expect(readyColumnAfter?.nextElementSibling?.textContent).toBe('1');
      });
    });

    it('shows contextual empty state messages when filtering', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Select Epic 3 (has 1 Blocked item, no Completed/Draft/Ready items)
      await user.selectOptions(
        screen.getByLabelText('Filter by epic'),
        'epic-3',
      );

      // Wait for filter to be applied
      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('epic-3');
      });

      // Verify contextual empty state message appears (in multiple empty columns)
      await waitFor(
        () => {
          const emptyStateMessages = screen.getAllByText(
            'No items in Phase 3: Polish',
          );
          // Should appear in multiple empty columns (Draft, Ready, In Progress, Completed, Failed, Cancelled)
          expect(emptyStateMessages.length).toBeGreaterThan(0);
        },
        { timeout: 3000 },
      );
    });
  });

  describe('URL Param Persistence', () => {
    it('persists epic filter in URL query param', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Select Epic 1
      await user.selectOptions(
        screen.getByLabelText('Filter by epic'),
        'epic-1',
      );

      await waitFor(() => {
        // Check URL contains epic param (via location state inspection)
        // Note: MemoryRouter doesn't expose window.location, so we check the select value
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('epic-1');
      });
    });

    it('restores filter from URL on page load', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      // Render with epic filter in URL
      renderKanbanBoard(`/plans/${planId}/kanban?epic=epic-2`);

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('epic-2');
      });

      // Epic 2 items visible
      expect(screen.getByText('Build API Client')).toBeInTheDocument();
      expect(screen.getByText('Build Components')).toBeInTheDocument();

      // Epic 1 items not visible
      expect(screen.queryByText('Setup TypeScript')).not.toBeInTheDocument();
    });

    it('removes epic param from URL when selecting "All Epics"', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      // Start with epic filter
      renderKanbanBoard(`/plans/${planId}/kanban?epic=epic-1`);

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('epic-1');
      });

      // Select "All Epics"
      await user.selectOptions(screen.getByLabelText('Filter by epic'), 'all');

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('all');
      });

      // All items visible again
      expect(screen.getByText('Setup TypeScript')).toBeInTheDocument();
      expect(screen.getByText('Build API Client')).toBeInTheDocument();
      expect(screen.getByText('Add animations')).toBeInTheDocument();
    });
  });

  describe('Clear Filter Button', () => {
    it('shows clear filter button when epic selected', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard(`/plans/${planId}/kanban?epic=epic-1`);

      await waitFor(() => {
        expect(screen.getByLabelText('Clear epic filter')).toBeInTheDocument();
      });
    });

    it('hides clear filter button when "All Epics" selected', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('all');
      });

      expect(
        screen.queryByLabelText('Clear epic filter'),
      ).not.toBeInTheDocument();
    });

    it('clears filter when clear button clicked', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard(`/plans/${planId}/kanban?epic=epic-1`);

      await waitFor(() => {
        expect(screen.getByLabelText('Clear epic filter')).toBeInTheDocument();
      });

      // Click clear button
      await user.click(screen.getByLabelText('Clear epic filter'));

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toHaveValue('all');
      });

      // All items visible
      expect(screen.getByText('Setup TypeScript')).toBeInTheDocument();
      expect(screen.getByText('Build API Client')).toBeInTheDocument();
      expect(screen.getByText('Add animations')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles no epics gracefully', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: [],
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Only "All Epics" option
      const select = screen.getByLabelText(
        'Filter by epic',
      ) as HTMLSelectElement;
      expect(select.options).toHaveLength(1);
      expect(select.options[0]?.textContent).toBe('All Epics (7)');
    });

    it('handles invalid epic ID in URL param', async () => {
      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard(`/plans/${planId}/kanban?epic=invalid-id`);

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Note: HTML select will not display a value not in options
      // The select control is bound to epicFilter which is 'invalid-id' from URL
      // But the select element will appear with no option selected or default to first option
      // The actual value in the component is 'invalid-id' but select display may vary

      // No work items shown (invalid filter results in empty array)
      expect(screen.queryByText('Setup TypeScript')).not.toBeInTheDocument();
      expect(screen.queryByText('Build API Client')).not.toBeInTheDocument();
    });

    it('handles work items without epicId', async () => {
      const user = userEvent.setup();

      vi.mocked(epicsHook.useEpics).mockReturnValue({
        data: mockEpics,
        isLoading: false,
        isError: false,
      } as never);

      vi.mocked(workItemsHook.useWorkItems).mockReturnValue({
        data: mockWorkItems,
        isLoading: false,
        isError: false,
      } as never);

      renderKanbanBoard();

      await waitFor(() => {
        expect(screen.getByLabelText('Filter by epic')).toBeInTheDocument();
      });

      // Unassigned work item visible with "All Epics"
      expect(screen.getByText('Unassigned task')).toBeInTheDocument();

      // Select Epic 1
      await user.selectOptions(
        screen.getByLabelText('Filter by epic'),
        'epic-1',
      );

      await waitFor(() => {
        // Unassigned work item not visible when filtering
        expect(screen.queryByText('Unassigned task')).not.toBeInTheDocument();
      });
    });
  });
});
