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

describe('WorkItemList', () => {
  const baseEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Epic 1',
      description: 'First epic',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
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
      epicId: 'epic-1',
      title: 'Work Item 1',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.High,
      body: 'Body 1',
      acceptanceCriteria: ['Criteria 1', 'Criteria 2'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-2',
      planId: 'plan-1',
      epicId: 'epic-1',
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
      epicId: 'epic-2',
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
      epicId: 'epic-2',
      title: 'Work Item 4',
      status: WorkItemStatus.Blocked,
      priority: WorkItemPriority.Critical,
      body: 'Body 4',
      acceptanceCriteria: ['Criteria 1', 'Criteria 2', 'Criteria 3'],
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
      data: { nodes: [], edges: [] },
      isLoading: false,
    });
  });

  describe('Rendering', () => {
    it('renders work items in table view by default', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Note: Both desktop (table) and mobile (card) views render in test environment (jsdom)
      // Use getAllByText to handle both
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);
    });

    it('displays correct work item count', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />);

      expect(screen.getByText('4 work items')).toBeInTheDocument();
    });

    it('shows singular form for 1 work item', () => {
      mockUseWorkItems.mockReturnValue({
        data: [baseWorkItems[0]],
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      expect(screen.getByText('1 work item')).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no work items exist', () => {
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      expect(screen.getByText('No work items yet')).toBeInTheDocument();
      expect(
        screen.getByText(/get started by creating your first work item/i),
      ).toBeInTheDocument();
    });

    it('shows create button in empty state when onCreateWorkItem provided', () => {
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: false,
      });

      const onCreateWorkItem = vi.fn();
      renderWithProviders(
        <WorkItemList planId="plan-1" onCreateWorkItem={onCreateWorkItem} />,
      );

      const createButtons = screen.getAllByRole('button', {
        name: /create work item/i,
      });
      expect(createButtons.length).toBeGreaterThan(0);
    });

    it('shows empty state when no work items match filters', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Filter by status that doesn't exist
      const statusCheckboxes = screen.getAllByRole('checkbox');
      const failedCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Failed'),
      );

      if (failedCheckbox) {
        await user.click(failedCheckbox);
      }

      expect(
        screen.getByText(/no work items match the selected filters/i),
      ).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('shows loading skeleton when work items are loading', () => {
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading/i);
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('shows loading skeleton when epics are loading', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading/i);
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('View Switching', () => {
    it('starts in table view by default', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Table should be visible (has thead)
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('switches to card view when card button clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const cardViewButton = screen.getAllByRole('button', {
        name: /card view/i,
      })[0];

      if (cardViewButton) {
        await user.click(cardViewButton);
      }

      // Cards should be visible (no longer a table)
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  describe('Epic Filter', () => {
    it('filters by selected epic', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicFilter, 'epic-1');

      // Only work items from epic-1 should be visible
      await waitFor(() => {
        expect(screen.getByText('2 work items')).toBeInTheDocument();
      });

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();
    });

    it('shows all work items when "All Epics" selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicFilter, 'epic-1');
      await user.selectOptions(epicFilter, 'all');

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 2').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 3').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);
    });
  });

  describe('Status Filter', () => {
    it('filters by single status', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const statusCheckboxes = screen.getAllByRole('checkbox');
      const readyCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Ready'),
      );

      if (readyCheckbox) {
        await user.click(readyCheckbox);
      }

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();
    });

    it('filters by multiple statuses', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const statusCheckboxes = screen.getAllByRole('checkbox');
      const readyCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Ready'),
      );
      const blockedCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Blocked'),
      );

      if (readyCheckbox && blockedCheckbox) {
        await user.click(readyCheckbox);
        await user.click(blockedCheckbox);
      }

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);
    });

    it('unchecking status removes from filter', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const statusCheckboxes = screen.getAllByRole('checkbox');
      const readyCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Ready'),
      );

      if (readyCheckbox) {
        await user.click(readyCheckbox);
        expect(screen.getByText('1 work item')).toBeInTheDocument();

        await user.click(readyCheckbox);
        expect(screen.getByText('4 work items')).toBeInTheDocument();
      }
    });
  });

  describe('Priority Filter', () => {
    it('filters by single priority', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const priorityCheckboxes = screen.getAllByRole('checkbox');
      const highCheckbox = priorityCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('High'),
      );

      if (highCheckbox) {
        await user.click(highCheckbox);
      }

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();
    });

    it('filters by multiple priorities', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const priorityCheckboxes = screen.getAllByRole('checkbox');
      const highCheckbox = priorityCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('High'),
      );
      const criticalCheckbox = priorityCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Critical'),
      );

      if (highCheckbox && criticalCheckbox) {
        await user.click(highCheckbox);
        await user.click(criticalCheckbox);
      }

      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.getAllByText('Work Item 4').length).toBeGreaterThan(0);
    });
  });

  describe('Combined Filters', () => {
    it('applies epic and status filters together', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Filter by epic-1
      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicFilter, 'epic-1');

      // Filter by Ready status
      const statusCheckboxes = screen.getAllByRole('checkbox');
      const readyCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Ready'),
      );

      if (readyCheckbox) {
        await user.click(readyCheckbox);
      }

      // Only Work Item 1 matches both filters
      expect(screen.getAllByText('Work Item 1').length).toBeGreaterThan(0);
      expect(screen.queryByText('Work Item 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 3')).not.toBeInTheDocument();
      expect(screen.queryByText('Work Item 4')).not.toBeInTheDocument();
    });

    it('clears all filters when Clear Filters button clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Apply epic filter
      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicFilter, 'epic-1');

      // Apply status filter that matches nothing
      const statusCheckboxes = screen.getAllByRole('checkbox');
      const completedCheckbox = statusCheckboxes.find((cb) =>
        cb.parentElement?.textContent?.includes('Completed'),
      );

      if (completedCheckbox) {
        await user.click(completedCheckbox);
      }

      // Should show empty state with Clear Filters button
      await waitFor(() => {
        expect(
          screen.getByText(/no work items match the selected filters/i),
        ).toBeInTheDocument();
      });

      // Click "Clear All" button (there are multiple, use first one)
      const clearButtons = screen.getAllByRole('button', {
        name: /clear all/i,
      });
      const firstButton = clearButtons[0];
      if (!firstButton) throw new Error('Clear All button not found');
      await user.click(firstButton);

      // All work items should be visible again
      await waitFor(() => {
        expect(screen.getByText('4 work items')).toBeInTheDocument();
      });
    });
  });

  describe('Sorting', () => {
    it('sorts by title ascending', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const titleHeader = screen.getByText('Title').closest('th');
      if (titleHeader) {
        await user.click(titleHeader);
      }

      const rows = screen.getAllByRole('row');
      const dataRows = rows.slice(1); // Skip header row
      expect(dataRows[0]?.textContent).toContain('Work Item 1');
      expect(dataRows[1]?.textContent).toContain('Work Item 2');
    });

    it('sorts by title descending on second click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const titleHeader = screen.getByText('Title').closest('th');
      if (titleHeader) {
        await user.click(titleHeader);
        await user.click(titleHeader);
      }

      const rows = screen.getAllByRole('row');
      const dataRows = rows.slice(1);
      expect(dataRows[0]?.textContent).toContain('Work Item 4');
      expect(dataRows[1]?.textContent).toContain('Work Item 3');
    });

    it('shows sort indicator on sorted column', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const titleHeader = screen.getByText('Title').closest('th');
      if (titleHeader) {
        await user.click(titleHeader);
        expect(titleHeader.textContent).toContain('↑');
      }
    });
  });

  describe('Pagination', () => {
    it('shows pagination when more than 50 items', () => {
      const manyWorkItems: WorkItem[] = Array.from({ length: 60 }, (_, i) => ({
        id: `wi-${i}`,
        planId: 'plan-1',
        epicId: 'epic-1',
        title: `Work Item ${i}`,
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: `Body ${i}`,
        acceptanceCriteria: [],
        createdAt: new Date(`2024-01-${(i % 28) + 1}`),
        updatedAt: new Date(`2024-01-${(i % 28) + 1}`),
      }));

      mockUseWorkItems.mockReturnValue({
        data: manyWorkItems,
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      expect(screen.getByText(/page 1 of 2/i)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /previous/i }),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
    });

    it('navigates to next page', async () => {
      const user = userEvent.setup();
      const manyWorkItems: WorkItem[] = Array.from({ length: 60 }, (_, i) => ({
        id: `wi-${i}`,
        planId: 'plan-1',
        epicId: 'epic-1',
        title: `Work Item ${i}`,
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: `Body ${i}`,
        acceptanceCriteria: [],
        createdAt: new Date(`2024-01-${(i % 28) + 1}`),
        updatedAt: new Date(`2024-01-${(i % 28) + 1}`),
      }));

      mockUseWorkItems.mockReturnValue({
        data: manyWorkItems,
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      const nextButton = screen.getByRole('button', { name: /next/i });
      await user.click(nextButton);

      expect(screen.getByText(/page 2 of 2/i)).toBeInTheDocument();
    });

    it('disables Previous button on first page', () => {
      const manyWorkItems: WorkItem[] = Array.from({ length: 60 }, (_, i) => ({
        id: `wi-${i}`,
        planId: 'plan-1',
        epicId: 'epic-1',
        title: `Work Item ${i}`,
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: `Body ${i}`,
        acceptanceCriteria: [],
        createdAt: new Date(`2024-01-${(i % 28) + 1}`),
        updatedAt: new Date(`2024-01-${(i % 28) + 1}`),
      }));

      mockUseWorkItems.mockReturnValue({
        data: manyWorkItems,
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      const prevButton = screen.getByRole('button', { name: /previous/i });
      expect(prevButton).toBeDisabled();
    });

    it('resets to page 1 when filters change', async () => {
      const user = userEvent.setup();
      const manyWorkItems: WorkItem[] = Array.from({ length: 60 }, (_, i) => ({
        id: `wi-${i}`,
        planId: 'plan-1',
        epicId: 'epic-1',
        title: `Work Item ${i}`,
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: `Body ${i}`,
        acceptanceCriteria: [],
        createdAt: new Date(`2024-01-${(i % 28) + 1}`),
        updatedAt: new Date(`2024-01-${(i % 28) + 1}`),
      }));

      mockUseWorkItems.mockReturnValue({
        data: manyWorkItems,
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Go to page 2
      const nextButton = screen.getByRole('button', { name: /next/i });
      await user.click(nextButton);
      expect(screen.getByText(/page 2 of 2/i)).toBeInTheDocument();

      // Change filter
      const epicFilter = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicFilter, 'epic-1');

      // Should reset to page 1
      expect(screen.getByText(/page 1 of/i)).toBeInTheDocument();
    });
  });

  describe('Create Button', () => {
    it('shows create button when onCreateWorkItem provided', () => {
      const onCreateWorkItem = vi.fn();
      renderWithProviders(
        <WorkItemList planId="plan-1" onCreateWorkItem={onCreateWorkItem} />,
      );

      const createButtons = screen.getAllByRole('button', {
        name: /create work item/i,
      });
      expect(createButtons.length).toBeGreaterThan(0);
    });

    it('calls onCreateWorkItem when button clicked', async () => {
      const user = userEvent.setup();
      const onCreateWorkItem = vi.fn();
      renderWithProviders(
        <WorkItemList planId="plan-1" onCreateWorkItem={onCreateWorkItem} />,
      );

      const createButton = screen.getAllByRole('button', {
        name: /create work item/i,
      })[0];

      if (createButton) {
        await user.click(createButton);
        expect(onCreateWorkItem).toHaveBeenCalledOnce();
      }
    });

    // Note: Create button is now in WorkItemsTab, not WorkItemList
    // WorkItemList is a pure list component without action buttons
  });

  describe('Work Item Click', () => {
    it('handles work item row click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const workItemElements = screen.getAllByText('Work Item 1');
      const workItemRow = workItemElements
        .find((el) => el.closest('tr'))
        ?.closest('tr');
      if (workItemRow) {
        await user.click(workItemRow);
        // Modal integration will be tested in Task 4.2
      }
    });

    it('handles work item card click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Switch to card view
      const cardViewButton = screen.getAllByRole('button', {
        name: /card view/i,
      })[0];

      if (cardViewButton) {
        await user.click(cardViewButton);

        const workItemElements = screen.getAllByText('Work Item 1');
        const workItemCard = workItemElements
          .find((el) => el.closest('button'))
          ?.closest('button');
        if (workItemCard) {
          await user.click(workItemCard);
          // Modal integration will be tested in Task 4.2
        }
      }
    });
  });

  describe('Accessibility', () => {
    it('has accessible table headers', () => {
      renderWithProviders(<WorkItemList planId="plan-1" />);

      expect(
        screen.getByRole('columnheader', { name: /title/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('columnheader', { name: /status/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('columnheader', { name: /priority/i }),
      ).toBeInTheDocument();
    });

    it('table rows are keyboard accessible', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      const workItemElements = screen.getAllByText('Work Item 1');
      const firstRow = workItemElements
        .find((el) => el.closest('tr'))
        ?.closest('tr');
      if (firstRow) {
        firstRow.focus();
        expect(document.activeElement).toBe(firstRow);

        await user.keyboard('{Enter}');
        // Modal integration will be tested in Task 4.2
      }
    });

    it('cards are keyboard accessible', async () => {
      const user = userEvent.setup();
      renderWithProviders(<WorkItemList planId="plan-1" />);

      // Switch to card view
      const cardViewButton = screen.getAllByRole('button', {
        name: /card view/i,
      })[0];

      if (cardViewButton) {
        await user.click(cardViewButton);

        const workItemElements = screen.getAllByText('Work Item 1');
        const firstCard = workItemElements
          .find((el) => el.closest('button'))
          ?.closest('button');
        if (firstCard) {
          firstCard.focus();
          expect(document.activeElement).toBe(firstCard);

          await user.keyboard('{Enter}');
          // Modal integration will be tested in Task 4.2
        }
      }
    });
  });

  describe('Security', () => {
    it('sanitizes work item titles (React escapes by default)', () => {
      const maliciousWorkItems: WorkItem[] = [
        {
          id: 'wi-1',
          planId: 'plan-1',
          title: '<script>alert("xss")</script>',
          status: WorkItemStatus.Ready,
          priority: WorkItemPriority.Medium,
          body: 'Body',
          acceptanceCriteria: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ];

      mockUseWorkItems.mockReturnValue({
        data: maliciousWorkItems,
        isLoading: false,
      });

      renderWithProviders(<WorkItemList planId="plan-1" />);

      const titleElements = screen.getAllByText(
        '<script>alert("xss")</script>',
      );
      expect(titleElements.length).toBeGreaterThan(0);

      // Check that the element is not a script tag
      const firstElement = titleElements[0];
      if (firstElement) {
        expect(firstElement.tagName).not.toBe('SCRIPT');
        expect(firstElement.textContent).toBe('<script>alert("xss")</script>');
      }
    });
  });
});
