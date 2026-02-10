import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { EpicHierarchy } from '../EpicHierarchy';

// Mock hooks
const mockUseEpics = vi.fn();
const mockUseWorkItems = vi.fn();
const mockUseUpdateEpic = vi.fn();

vi.mock('../../../api/hooks/useEpics', () => ({
  useEpics: () => mockUseEpics(),
  useUpdateEpic: () => mockUseUpdateEpic(),
}));

vi.mock('../../../api/hooks/useWorkItems', () => ({
  useWorkItems: () => mockUseWorkItems(),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('EpicHierarchy', () => {
  // Helper to expand all epics
  async function expandAll() {
    const expandAllButton = screen.getByRole('button', { name: /expand all/i });
    await userEvent.setup().click(expandAllButton);
    await waitFor(() => {
      // Wait for expansion to complete
    });
  }

  const baseEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Epic 1 (Root)',
      description: 'Root epic',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
      planId: 'plan-1',
      title: 'Epic 2 (Child of 1)',
      description: 'Child epic',
      order: 2,
      parentEpicId: 'epic-1',
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'epic-3',
      planId: 'plan-1',
      title: 'Epic 3 (Grandchild of 1)',
      description: 'Grandchild epic',
      order: 3,
      parentEpicId: 'epic-2',
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
    {
      id: 'epic-4',
      planId: 'plan-1',
      title: 'Epic 4 (Root)',
      description: 'Another root epic',
      order: 4,
      createdAt: new Date('2024-01-04'),
      updatedAt: new Date('2024-01-04'),
    },
  ];

  const baseWorkItems: WorkItem[] = [
    {
      id: 'wi-1',
      planId: 'plan-1',
      epicId: 'epic-1',
      title: 'Work Item 1',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Medium,
      body: 'Body 1',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-2',
      planId: 'plan-1',
      epicId: 'epic-2',
      title: 'Work Item 2',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.Medium,
      body: 'Body 2',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
  ];

  beforeEach(() => {
    localStorageMock.clear();
    mockUseEpics.mockReturnValue({
      data: baseEpics,
      isLoading: false,
    });
    mockUseWorkItems.mockReturnValue({
      data: baseWorkItems,
      isLoading: false,
    });
    mockUseUpdateEpic.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });
  });

  describe('Rendering', () => {
    it('renders tree structure from flat epic list', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all epics
      await expandAll();

      expect(screen.getByText('Epic 1 (Root)')).toBeInTheDocument();
      expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();
      expect(screen.getByText('Epic 3 (Grandchild of 1)')).toBeInTheDocument();
      expect(screen.getByText('Epic 4 (Root)')).toBeInTheDocument();
    });

    it('displays root epic count', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      expect(screen.getByText(/4 epics \(2 root\)/i)).toBeInTheDocument();
    });

    it('displays depth for each epic', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all depth levels
      await expandAll();

      expect(screen.getAllByText(/depth: 1/i).length).toBeGreaterThan(0); // Root epics
      expect(screen.getByText(/depth: 2/i)).toBeInTheDocument(); // Child of root
      expect(screen.getByText(/depth: 3/i)).toBeInTheDocument(); // Grandchild
    });

    it('displays work item counts for each epic', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all work item counts
      await expandAll();

      expect(screen.getByText(/1\/1 tasks/i)).toBeInTheDocument(); // Epic 1
      expect(screen.getByText(/0\/1 tasks/i)).toBeInTheDocument(); // Epic 2
    });

    it('displays progress percentage', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all progress percentages
      await expandAll();

      expect(screen.getByText(/100% complete/i)).toBeInTheDocument(); // Epic 1 (1/1)
      const zeroPercentElements = screen.getAllByText(/0% complete/i);
      expect(zeroPercentElements.length).toBeGreaterThan(0); // Epic 2, 3, 4 have 0%
    });

    it('shows max depth warning for epics at depth 3', async () => {
      // Epic 3 has node.depth=2 (display "Depth: 3"), but MAX_DEPTH=3
      // Warning only shows when node.depth >= MAX_DEPTH (i.e., depth >= 3)
      // So we need an epic at depth 3 (display "Depth: 4") to trigger warning

      // Add a fourth-level epic to test max depth warning
      const epicsWithMaxDepth = [
        ...baseEpics,
        {
          id: 'epic-5',
          planId: 'plan-1',
          title: 'Epic 5 (Great-grandchild)',
          description: 'Fourth level epic',
          order: 5,
          parentEpicId: 'epic-3',
          createdAt: new Date('2024-01-05'),
          updatedAt: new Date('2024-01-05'),
        },
      ];

      mockUseEpics.mockReturnValue({
        data: epicsWithMaxDepth,
        isLoading: false,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see epic-5 at depth 4
      await expandAll();

      const maxDepthWarnings = screen.getAllByText(/max depth/i);
      expect(maxDepthWarnings).toHaveLength(1); // Only epic-5 at depth 3 (display 4)
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no epics', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: false,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      expect(screen.getByText('No epics yet')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('shows skeleton cards when epics are loading', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(3);
    });

    it('shows skeleton cards when work items are loading', () => {
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(3);
    });
  });

  describe('Tree Structure', () => {
    it('indents child epics visually', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see child epics
      await expandAll();

      // Find the draggable div that has the marginLeft style
      const epic2Item = screen
        .getByText('Epic 2 (Child of 1)')
        .closest('[role="treeitem"]');
      const epic3Item = screen
        .getByText('Epic 3 (Grandchild of 1)')
        .closest('[role="treeitem"]');

      // The marginLeft is on the inner draggable div
      const epic2Draggable = epic2Item?.querySelector(
        '[data-rfd-draggable-id]',
      );
      const epic3Draggable = epic3Item?.querySelector(
        '[data-rfd-draggable-id]',
      );

      expect(epic2Draggable).toHaveStyle({ marginLeft: '24px' }); // 1 level * 24px
      expect(epic3Draggable).toHaveStyle({ marginLeft: '48px' }); // 2 levels * 24px
    });

    it('shows connection lines for nested epics', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see nested groups
      await expandAll();

      const groups = screen.getAllByRole('group');
      expect(groups.length).toBeGreaterThan(0);

      // Groups should have border-left for connection lines
      for (const group of groups) {
        expect(group.className).toContain('border-l-2');
      }
    });
  });

  describe('Expand/Collapse Controls', () => {
    it('shows expand button for parent epics', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const expandButtons = screen.getAllByLabelText(/expand/i);
      expect(expandButtons.length).toBeGreaterThan(0);
    });

    it('does not show expand button for leaf epics', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all epics
      await expandAll();

      // Epic 3 and Epic 4 are leaf epics (no children)
      // Ensure they don't have expand buttons (they should have empty div spacers)
      const allButtons = screen.getAllByRole('button');
      const expandButtons = allButtons.filter((btn) =>
        btn.getAttribute('aria-label')?.match(/expand|collapse/i),
      );

      // Only Epic 1 and Epic 2 should have expand buttons (they have children)
      expect(expandButtons.length).toBe(2);
    });

    it('toggles expand/collapse on button click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Initially collapsed - expand first to see Epic 2
      await expandAll();
      expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();

      // Click collapse button on Epic 1
      const collapseButton = screen.getAllByLabelText(/collapse/i)[0];
      if (collapseButton) {
        await user.click(collapseButton);
      }

      // Epic 2 should now be hidden (not in DOM due to conditional rendering)
      await waitFor(() => {
        expect(
          screen.queryByText('Epic 2 (Child of 1)'),
        ).not.toBeInTheDocument();
      });
    });

    it('shows chevron-down when expanded', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see collapse buttons
      await expandAll();

      const collapseButtons = screen.getAllByLabelText(/collapse/i);
      expect(collapseButtons.length).toBeGreaterThan(0);
    });

    it('shows chevron-right when collapsed', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Initially collapsed - should already show expand buttons
      const expandButtons = screen.getAllByLabelText(/expand/i);
      expect(expandButtons.length).toBeGreaterThan(0);

      // Verify by expanding and then collapsing
      await expandAll();
      const collapseButton = screen.getAllByLabelText(/collapse/i)[0];
      if (collapseButton) {
        await user.click(collapseButton);
      }

      // Should now show expand button again
      await waitFor(() => {
        const expandButtonsAfter = screen.getAllByLabelText(/expand/i);
        expect(expandButtonsAfter.length).toBeGreaterThan(0);
      });
    });

    it('announces collapse action to screen readers', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all first to get collapse buttons
      await expandAll();

      const collapseButton = screen.getAllByLabelText(/collapse/i)[0];
      if (collapseButton) {
        await user.click(collapseButton);
      }

      await waitFor(() => {
        expect(screen.getByText(/collapsed epic 1/i)).toBeInTheDocument();
      });
    });

    it('announces expand action to screen readers', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Starts collapsed - click expand
      const expandButton = screen.getAllByLabelText(/expand/i)[0];
      if (expandButton) {
        await user.click(expandButton);
      }

      await waitFor(() => {
        expect(screen.getByText(/expanded epic 1/i)).toBeInTheDocument();
      });
    });
  });

  describe('Expand All / Collapse All', () => {
    it('shows expand all button', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      expect(
        screen.getByRole('button', { name: /expand all/i }),
      ).toBeInTheDocument();
    });

    it('shows collapse all button', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      expect(
        screen.getByRole('button', { name: /collapse all/i }),
      ).toBeInTheDocument();
    });

    it('expands all epics on expand all click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // First collapse all
      const collapseAllButton = screen.getByRole('button', {
        name: /collapse all/i,
      });
      await user.click(collapseAllButton);

      // Then expand all
      const expandAllButton = screen.getByRole('button', {
        name: /expand all/i,
      });
      await user.click(expandAllButton);

      // All children should be visible
      await waitFor(() => {
        expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();
        expect(
          screen.getByText('Epic 3 (Grandchild of 1)'),
        ).toBeInTheDocument();
      });
    });

    it('collapses all epics on collapse all click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const collapseAllButton = screen.getByRole('button', {
        name: /collapse all/i,
      });
      await user.click(collapseAllButton);

      // Children should be hidden
      await waitFor(() => {
        expect(
          screen.queryByText('Epic 2 (Child of 1)'),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByText('Epic 3 (Grandchild of 1)'),
        ).not.toBeInTheDocument();
      });
    });

    it('announces expand all to screen readers', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const expandAllButton = screen.getByRole('button', {
        name: /expand all/i,
      });
      await user.click(expandAllButton);

      await waitFor(() => {
        expect(
          screen.getByText(/expanded all 2 parent epics/i),
        ).toBeInTheDocument();
      });
    });

    it('announces collapse all to screen readers', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const collapseAllButton = screen.getByRole('button', {
        name: /collapse all/i,
      });
      await user.click(collapseAllButton);

      await waitFor(() => {
        expect(screen.getByText(/collapsed all epics/i)).toBeInTheDocument();
      });
    });
  });

  describe('Expansion State Persistence', () => {
    it('persists expansion state to localStorage', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all first
      await expandAll();

      // Then collapse Epic 1
      const collapseButton = screen.getAllByLabelText(/collapse/i)[0];
      if (collapseButton) {
        await user.click(collapseButton);
      }

      await waitFor(() => {
        const saved = localStorageMock.getItem('epic-tree-expanded');
        expect(saved).toBeTruthy();
      });
    });

    it('restores expansion state from localStorage on mount', () => {
      // Pre-populate localStorage with collapsed state
      localStorageMock.setItem(
        'epic-tree-expanded',
        JSON.stringify(['epic-1', 'epic-2']),
      );

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Epic 1 and Epic 2 should be expanded
      expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();
      expect(screen.getByText('Epic 3 (Grandchild of 1)')).toBeInTheDocument();
    });
  });

  describe('WAI-ARIA Tree Pattern', () => {
    it('has role="tree" on container', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      expect(
        screen.getByRole('tree', { name: /epic hierarchy/i }),
      ).toBeInTheDocument();
    });

    it('has role="treeitem" on each epic', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all 4 treeitems
      await expandAll();

      const treeitems = screen.getAllByRole('treeitem');
      expect(treeitems.length).toBe(4);
    });

    it('has aria-expanded on parent epics', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // No need to expand - aria-expanded should be present even when collapsed
      const epic1Item = screen
        .getByText('Epic 1 (Root)')
        .closest('[role="treeitem"]');
      expect(epic1Item).toHaveAttribute('aria-expanded');
    });

    it('sets aria-level correctly for depth', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all epics
      await expandAll();

      const epic1Item = screen
        .getByText('Epic 1 (Root)')
        .closest('[role="treeitem"]');
      const epic2Item = screen
        .getByText('Epic 2 (Child of 1)')
        .closest('[role="treeitem"]');
      const epic3Item = screen
        .getByText('Epic 3 (Grandchild of 1)')
        .closest('[role="treeitem"]');

      expect(epic1Item).toHaveAttribute('aria-level', '1');
      expect(epic2Item).toHaveAttribute('aria-level', '2');
      expect(epic3Item).toHaveAttribute('aria-level', '3');
    });

    it('sets aria-posinset for position in list', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // No need to expand - aria-posinset is on root epic
      const epic1Item = screen
        .getByText('Epic 1 (Root)')
        .closest('[role="treeitem"]');
      expect(epic1Item).toHaveAttribute('aria-posinset', '1');
    });

    it('has role="group" for nested children', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see nested groups
      await expandAll();

      const groups = screen.getAllByRole('group');
      expect(groups.length).toBeGreaterThan(0);
    });
  });

  describe('Keyboard Navigation', () => {
    it('manages focus with tabIndex', async () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Expand all to see all treeitems
      await expandAll();

      const treeitems = screen.getAllByRole('treeitem');

      // First item should be focusable
      expect(treeitems[0]).toHaveAttribute('tabIndex', '0');

      // Other items should not be in tab order initially
      expect(treeitems[1]).toHaveAttribute('tabIndex', '-1');
    });

    it('expands node on Enter key', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Starts collapsed - Epic 2 should not be visible
      expect(screen.queryByText('Epic 2 (Child of 1)')).not.toBeInTheDocument();

      // Focus Epic 1 and press Enter to expand
      const epic1Item = screen
        .getByText('Epic 1 (Root)')
        .closest('[role="treeitem"]') as HTMLElement;
      epic1Item.focus();
      await user.keyboard('{Enter}');

      // Epic 2 should now be visible
      await waitFor(() => {
        expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();
      });
    });

    it('expands node on Space key', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Starts collapsed - Epic 2 should not be visible
      expect(screen.queryByText('Epic 2 (Child of 1)')).not.toBeInTheDocument();

      // Focus Epic 1 and press Space to expand
      const epic1Item = screen
        .getByText('Epic 1 (Root)')
        .closest('[role="treeitem"]') as HTMLElement;
      epic1Item.focus();
      await user.keyboard(' ');

      // Epic 2 should now be visible
      await waitFor(() => {
        expect(screen.getByText('Epic 2 (Child of 1)')).toBeInTheDocument();
      });
    });
  });

  describe('Drag and Drop', () => {
    it('renders drag handles for visible epics', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      // Only root epics (Epic 1 and Epic 4) are visible by default (collapsed state)
      const dragHandles = screen.getAllByLabelText(/drag to change parent/i);
      expect(dragHandles).toHaveLength(2);
    });

    it('disables drag handles when loading', () => {
      mockUseUpdateEpic.mockReturnValue({
        mutate: vi.fn(),
        isPending: true,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const dragHandles = screen.queryAllByLabelText(/drag to change parent/i);
      expect(dragHandles).toHaveLength(0); // Should not render when disabled
    });
  });

  describe('Action Buttons', () => {
    it('renders edit button for each visible epic', () => {
      const onEdit = vi.fn();
      renderWithProviders(
        <EpicHierarchy planId="plan-1" onEditEpic={onEdit} />,
      );

      // Only root epics (Epic 1 and Epic 4) are visible by default (collapsed state)
      const editButtons = screen.getAllByLabelText(/edit epic/i);
      expect(editButtons).toHaveLength(2);
    });

    it('renders delete button for each visible epic', () => {
      const onDelete = vi.fn();
      renderWithProviders(
        <EpicHierarchy planId="plan-1" onDeleteEpic={onDelete} />,
      );

      // Only root epics (Epic 1 and Epic 4) are visible by default (collapsed state)
      const deleteButtons = screen.getAllByLabelText(/delete epic/i);
      expect(deleteButtons).toHaveLength(2);
    });

    it('calls onEditEpic when edit button clicked', async () => {
      const user = userEvent.setup();
      const onEdit = vi.fn();
      renderWithProviders(
        <EpicHierarchy planId="plan-1" onEditEpic={onEdit} />,
      );

      const editButton = screen.getByLabelText(/edit epic 1/i);
      await user.click(editButton);

      expect(onEdit).toHaveBeenCalledWith('epic-1');
    });

    it('calls onDeleteEpic when delete button clicked', async () => {
      const user = userEvent.setup();
      const onDelete = vi.fn();
      renderWithProviders(
        <EpicHierarchy planId="plan-1" onDeleteEpic={onDelete} />,
      );

      const deleteButton = screen.getByLabelText(/delete epic 1/i);
      await user.click(deleteButton);

      expect(onDelete).toHaveBeenCalledWith('epic-1');
    });
  });

  describe('Security', () => {
    it('sanitizes epic titles (React escapes by default)', () => {
      const maliciousEpic = baseEpics[0];
      if (!maliciousEpic) {
        throw new Error('Base epic not initialized');
      }

      const epicsWithXSS: Epic[] = [
        {
          ...maliciousEpic,
          title: '<script>alert("xss")</script>',
        },
      ];

      mockUseEpics.mockReturnValue({
        data: epicsWithXSS,
        isLoading: false,
      });

      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });
  });

  describe('Screen Reader Announcements', () => {
    it('has live region for announcements', () => {
      renderWithProviders(<EpicHierarchy planId="plan-1" />);

      const liveRegion = screen
        .getAllByRole('status', { hidden: true })
        .find(
          (el) =>
            el.getAttribute('aria-live') === 'polite' &&
            el.getAttribute('aria-atomic') === 'true',
        );

      expect(liveRegion).toBeDefined();
    });
  });
});
