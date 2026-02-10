import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { EpicList } from '../EpicList';

// Mock hooks
const mockUseEpics = vi.fn();
const mockUseWorkItems = vi.fn();
const mockReorderEpics = vi.fn();

vi.mock('../../../api/hooks/useEpics', () => ({
  useEpics: () => mockUseEpics(),
  useReorderEpics: () => mockReorderEpics(),
}));

vi.mock('../../../api/hooks/useWorkItems', () => ({
  useWorkItems: () => mockUseWorkItems(),
}));

describe('EpicList', () => {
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
    {
      id: 'epic-3',
      planId: 'plan-1',
      title: 'Epic 3',
      description: 'Third epic',
      order: 3,
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
  ];

  const baseWorkItems: WorkItem[] = [
    // Epic 1: 0% progress (0/2 completed)
    {
      id: 'wi-1',
      planId: 'plan-1',
      epicId: 'epic-1',
      title: 'Work Item 1',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.Medium,
      body: 'Body 1',
      acceptanceCriteria: [],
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
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    // Epic 2: 50% progress (1/2 completed)
    {
      id: 'wi-3',
      planId: 'plan-1',
      epicId: 'epic-2',
      title: 'Work Item 3',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.High,
      body: 'Body 3',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'wi-4',
      planId: 'plan-1',
      epicId: 'epic-2',
      title: 'Work Item 4',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.Low,
      body: 'Body 4',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    // Epic 3: 100% progress (2/2 completed)
    {
      id: 'wi-5',
      planId: 'plan-1',
      epicId: 'epic-3',
      title: 'Work Item 5',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Critical,
      body: 'Body 5',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
    {
      id: 'wi-6',
      planId: 'plan-1',
      epicId: 'epic-3',
      title: 'Work Item 6',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Medium,
      body: 'Body 6',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
  ];

  beforeEach(() => {
    mockUseEpics.mockReturnValue({
      data: baseEpics,
      isLoading: false,
    });
    mockUseWorkItems.mockReturnValue({
      data: baseWorkItems,
      isLoading: false,
    });
    mockReorderEpics.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });
  });

  describe('Rendering', () => {
    it('renders epic cards from API data', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      expect(screen.getByText('Epic 1')).toBeInTheDocument();
      expect(screen.getByText('Epic 2')).toBeInTheDocument();
      expect(screen.getByText('Epic 3')).toBeInTheDocument();
    });

    it('displays correct epic count', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      expect(screen.getByText('3 epics')).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('handles empty state when no epics', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      expect(screen.getByText('No epics yet')).toBeInTheDocument();
      expect(
        screen.getByText(/get started by creating your first epic/i),
      ).toBeInTheDocument();
    });

    it('shows create button in empty state', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: false,
      });

      const onCreateEpic = vi.fn();
      renderWithProviders(
        <EpicList planId="plan-1" onCreateEpic={onCreateEpic} />,
      );

      const createButton = screen.getByRole('button', { name: /create epic/i });
      expect(createButton).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('handles loading state with skeletons', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(3);
    });

    it('shows loading when work items are loading', () => {
      mockUseEpics.mockReturnValue({
        data: baseEpics,
        isLoading: false,
      });
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(3);
    });
  });

  describe('Status Filter', () => {
    it('filters by "All" status (default)', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      expect(screen.getByText('Epic 1')).toBeInTheDocument();
      expect(screen.getByText('Epic 2')).toBeInTheDocument();
      expect(screen.getByText('Epic 3')).toBeInTheDocument();
      expect(screen.getByText('3 epics')).toBeInTheDocument();
    });

    it('filters by "Draft" status (0% progress)', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'draft');

      // Only Epic 1 (0% progress) should be visible
      expect(screen.getByText('Epic 1')).toBeInTheDocument();
      expect(screen.queryByText('Epic 2')).not.toBeInTheDocument();
      expect(screen.queryByText('Epic 3')).not.toBeInTheDocument();
      expect(screen.getByText('1 epic')).toBeInTheDocument();
    });

    it('filters by "Active" status (1-99% progress)', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'active');

      // Only Epic 2 (50% progress) should be visible
      expect(screen.queryByText('Epic 1')).not.toBeInTheDocument();
      expect(screen.getByText('Epic 2')).toBeInTheDocument();
      expect(screen.queryByText('Epic 3')).not.toBeInTheDocument();
      expect(screen.getByText('1 epic')).toBeInTheDocument();
    });

    it('filters by "Completed" status (100% progress)', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'completed');

      // Only Epic 3 (100% progress) should be visible
      expect(screen.queryByText('Epic 1')).not.toBeInTheDocument();
      expect(screen.queryByText('Epic 2')).not.toBeInTheDocument();
      expect(screen.getByText('Epic 3')).toBeInTheDocument();
      expect(screen.getByText('1 epic')).toBeInTheDocument();
    });

    it('shows message when no epics match filter', async () => {
      const user = userEvent.setup();

      // All epics have work items, so none are in draft (0% progress)
      // Change Epic 1 to have completed items
      const workItemsAllCompleted = baseWorkItems.map((wi) => ({
        ...wi,
        status: WorkItemStatus.Completed,
      }));

      mockUseWorkItems.mockReturnValue({
        data: workItemsAllCompleted,
        isLoading: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'draft');

      expect(screen.getByText(/no draft epics found/i)).toBeInTheDocument();
    });
  });

  describe('Sort by Order', () => {
    it('sorts epics by order ascending', () => {
      const epic0 = baseEpics[0];
      const epic1 = baseEpics[1];
      const epic2 = baseEpics[2];

      if (!epic0 || !epic1 || !epic2) {
        throw new Error('Base epics not initialized');
      }

      const unorderedEpics: Epic[] = [
        { ...epic2, order: 3 },
        { ...epic0, order: 1 },
        { ...epic1, order: 2 },
      ];

      mockUseEpics.mockReturnValue({
        data: unorderedEpics,
        isLoading: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const epics = screen.getAllByRole('button', { name: /epic:/i });
      expect(epics[0]).toHaveAccessibleName(/epic: epic 1/i);
      expect(epics[1]).toHaveAccessibleName(/epic: epic 2/i);
      expect(epics[2]).toHaveAccessibleName(/epic: epic 3/i);
    });
  });

  describe('Progress Calculation', () => {
    it('calculates progress accurately', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      // Epic 1: 0/2 completed = 0%
      const epic1 = screen.getByRole('button', {
        name: /epic: epic 1.*0% complete/i,
      });
      expect(epic1).toBeInTheDocument();

      // Epic 2: 1/2 completed = 50%
      const epic2 = screen.getByRole('button', {
        name: /epic: epic 2.*50% complete/i,
      });
      expect(epic2).toBeInTheDocument();

      // Epic 3: 2/2 completed = 100%
      const epic3 = screen.getByRole('button', {
        name: /epic: epic 3.*100% complete/i,
      });
      expect(epic3).toBeInTheDocument();
    });

    it('handles epics with no work items (0% progress)', () => {
      mockUseWorkItems.mockReturnValue({
        data: [],
        isLoading: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      // All epics should show 0% progress
      const epics = screen.getAllByRole('button', { name: /0% complete/i });
      expect(epics).toHaveLength(3);
    });
  });

  describe('Work Item Counts', () => {
    it('displays correct work item counts', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      // Epic 1: 0/2 tasks
      expect(screen.getByText('0/2 tasks')).toBeInTheDocument();

      // Epic 2: 1/2 tasks
      expect(screen.getByText('1/2 tasks')).toBeInTheDocument();

      // Epic 3: 2/2 tasks
      expect(screen.getByText('2/2 tasks')).toBeInTheDocument();
    });
  });

  describe('Create Button', () => {
    it('shows create button when onCreateEpic provided', () => {
      const onCreateEpic = vi.fn();
      renderWithProviders(
        <EpicList planId="plan-1" onCreateEpic={onCreateEpic} />,
      );

      const createButton = screen.getByRole('button', { name: /create epic/i });
      expect(createButton).toBeInTheDocument();
    });

    it('calls onCreateEpic when create button clicked', async () => {
      const user = userEvent.setup();
      const onCreateEpic = vi.fn();
      renderWithProviders(
        <EpicList planId="plan-1" onCreateEpic={onCreateEpic} />,
      );

      const createButton = screen.getByRole('button', { name: /create epic/i });
      await user.click(createButton);

      expect(onCreateEpic).toHaveBeenCalledOnce();
    });

    it('does not show create button when onCreateEpic not provided', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const createButton = screen.queryByRole('button', {
        name: /create epic/i,
      });
      expect(createButton).not.toBeInTheDocument();
    });
  });

  describe('Security', () => {
    it('sanitizes epic titles (React escapes by default)', () => {
      const epic0 = baseEpics[0];

      if (!epic0) {
        throw new Error('Base epic 0 not initialized');
      }

      const maliciousEpics: Epic[] = [
        {
          ...epic0,
          title: '<script>alert("xss")</script>',
        },
      ];

      mockUseEpics.mockReturnValue({
        data: maliciousEpics,
        isLoading: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });
  });

  describe('Accessibility', () => {
    it('epic list has proper ARIA label', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const list = screen.getByRole('list', { name: /epics/i });
      expect(list).toBeInTheDocument();
    });

    it('status filter is keyboard accessible', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      filter.focus();
      expect(filter).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');
    });

    it('announces filter state changes for screen readers', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'draft');

      // Output element is used instead of role="status"
      const outputs = screen.getAllByText(/showing 1 draft epic/i);
      expect(outputs[0]).toBeInTheDocument();
    });
  });

  describe('Drag and Drop Reordering', () => {
    it('renders drag handles for each epic', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const dragHandles = screen.getAllByLabelText(/drag to reorder epic/i);
      expect(dragHandles).toHaveLength(3);
    });

    it('renders move up/down buttons for keyboard users', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      // Each epic should have Move Up and Move Down buttons
      const moveUpButtons = screen.getAllByLabelText(/move .* up/i);
      const moveDownButtons = screen.getAllByLabelText(/move .* down/i);

      expect(moveUpButtons).toHaveLength(3);
      expect(moveDownButtons).toHaveLength(3);
    });

    it('disables Move Up button for first epic', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 1 up/i);
      expect(moveUpButton).toBeDisabled();
    });

    it('disables Move Down button for last epic', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveDownButton = screen.getByLabelText(/move epic 3 down/i);
      expect(moveDownButton).toBeDisabled();
    });

    it('enables Move Up for non-first epics', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 2 up/i);
      expect(moveUpButton).toBeEnabled();
    });

    it('enables Move Down for non-last epics', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveDownButton = screen.getByLabelText(/move epic 1 down/i);
      expect(moveDownButton).toBeEnabled();
    });

    it('calls reorderEpics mutation when Move Up clicked', async () => {
      const user = userEvent.setup();
      const mutateFn = vi.fn();
      mockReorderEpics.mockReturnValue({
        mutate: mutateFn,
        isPending: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 2 up/i);
      await user.click(moveUpButton);

      // Epic 2 should move to position 0, Epic 1 to position 1
      expect(mutateFn).toHaveBeenCalledWith(['epic-2', 'epic-1', 'epic-3']);
    });

    it('calls reorderEpics mutation when Move Down clicked', async () => {
      const user = userEvent.setup();
      const mutateFn = vi.fn();
      mockReorderEpics.mockReturnValue({
        mutate: mutateFn,
        isPending: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const moveDownButton = screen.getByLabelText(/move epic 1 down/i);
      await user.click(moveDownButton);

      // Epic 1 should move to position 1, Epic 2 to position 0
      expect(mutateFn).toHaveBeenCalledWith(['epic-2', 'epic-1', 'epic-3']);
    });

    it('announces reorder action to screen readers on Move Up', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 2 up/i);
      await user.click(moveUpButton);

      const announcement = screen.getByText(
        /epic 2 moved up to position 1 of 3/i,
      );
      expect(announcement).toBeInTheDocument();
      expect(announcement).toHaveAttribute('aria-live', 'polite');
    });

    it('announces reorder action to screen readers on Move Down', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveDownButton = screen.getByLabelText(/move epic 1 down/i);
      await user.click(moveDownButton);

      const announcement = screen.getByText(
        /epic 1 moved down to position 2 of 3/i,
      );
      expect(announcement).toBeInTheDocument();
      expect(announcement).toHaveAttribute('aria-live', 'polite');
    });

    it('disables drag and drop when mutation is pending', () => {
      mockReorderEpics.mockReturnValue({
        mutate: vi.fn(),
        isPending: true,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      // Drag handles should not be rendered when disabled
      const dragHandles = screen.queryAllByLabelText(/drag to reorder epic/i);
      expect(dragHandles).toHaveLength(0);
    });

    it('disables move buttons when mutation is pending', () => {
      mockReorderEpics.mockReturnValue({
        mutate: vi.fn(),
        isPending: true,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      // Move buttons should not be rendered when disabled
      const moveButtons = screen.queryAllByLabelText(/move .* (up|down)/i);
      expect(moveButtons).toHaveLength(0);
    });

    it('disables drag and drop when epics are loading', () => {
      mockUseEpics.mockReturnValue({
        data: [],
        isLoading: true,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      // Should show skeleton, not drag handles
      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(3);
    });

    it('handles Move Up at boundary (first epic)', async () => {
      const user = userEvent.setup();
      const mutateFn = vi.fn();
      mockReorderEpics.mockReturnValue({
        mutate: mutateFn,
        isPending: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 1 up/i);
      expect(moveUpButton).toBeDisabled();

      await user.click(moveUpButton);

      // Should not call mutation
      expect(mutateFn).not.toHaveBeenCalled();
    });

    it('handles Move Down at boundary (last epic)', async () => {
      const user = userEvent.setup();
      const mutateFn = vi.fn();
      mockReorderEpics.mockReturnValue({
        mutate: mutateFn,
        isPending: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      const moveDownButton = screen.getByLabelText(/move epic 3 down/i);
      expect(moveDownButton).toBeDisabled();

      await user.click(moveDownButton);

      // Should not call mutation
      expect(mutateFn).not.toHaveBeenCalled();
    });

    it('maintains focus on epic card after reordering', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicList planId="plan-1" />);

      const moveUpButton = screen.getByLabelText(/move epic 2 up/i);
      moveUpButton.focus();
      expect(moveUpButton).toHaveFocus();

      await user.click(moveUpButton);

      // Focus should remain on the button after click
      expect(moveUpButton).toHaveFocus();
    });

    it('works with filtered epics (only reorders visible epics)', async () => {
      const user = userEvent.setup();
      const mutateFn = vi.fn();
      mockReorderEpics.mockReturnValue({
        mutate: mutateFn,
        isPending: false,
      });

      renderWithProviders(<EpicList planId="plan-1" />);

      // Filter to show only active epics (Epic 2 with 50% progress)
      const filter = screen.getByLabelText(/filter epics by status/i);
      await user.selectOptions(filter, 'active');

      // Only Epic 2 should be visible
      expect(screen.getByText('Epic 2')).toBeInTheDocument();
      expect(screen.queryByText('Epic 1')).not.toBeInTheDocument();
      expect(screen.queryByText('Epic 3')).not.toBeInTheDocument();

      // Both Move Up and Move Down should be disabled (only one epic visible)
      const moveUpButton = screen.getByLabelText(/move epic 2 up/i);
      const moveDownButton = screen.getByLabelText(/move epic 2 down/i);

      expect(moveUpButton).toBeDisabled();
      expect(moveDownButton).toBeDisabled();
    });

    it('applies visual feedback during drag (isDragging state)', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      // Cards should have default hover:shadow-lg class when not dragging
      const epicCards = screen.getAllByRole('article');
      for (const card of epicCards) {
        expect(card.className).toContain('hover:shadow-lg');
        expect(card.className).not.toContain('shadow-2xl');
      }
    });

    it('shows screen reader announcement area', () => {
      renderWithProviders(<EpicList planId="plan-1" />);

      // Get all status elements (drag-and-drop library adds some too)
      const announcements = screen.getAllByRole('status', { hidden: true });

      // Find our announcement element (has aria-atomic and aria-live="polite")
      const ourAnnouncement = announcements.find(
        (el) =>
          el.getAttribute('aria-atomic') === 'true' &&
          el.getAttribute('aria-live') === 'polite' &&
          el.classList.contains('sr-only'),
      );

      expect(ourAnnouncement).toBeDefined();
      expect(ourAnnouncement).toHaveAttribute('aria-live', 'polite');
      expect(ourAnnouncement).toHaveAttribute('aria-atomic', 'true');
      expect(ourAnnouncement).toHaveClass('sr-only');
    });
  });
});
