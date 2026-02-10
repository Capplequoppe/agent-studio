import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanColumn } from '../KanbanColumn';

// Mock @tanstack/react-virtual
vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: vi.fn(() => ({
    getTotalSize: () => 6000, // 50 items * 120px
    getVirtualItems: () => [
      { index: 0, start: 0, size: 120, key: '0' },
      { index: 1, start: 120, size: 120, key: '1' },
      { index: 2, start: 240, size: 120, key: '2' },
    ],
  })),
}));

// Mock KanbanCard component
vi.mock('../KanbanCard', () => ({
  KanbanCard: ({
    workItem,
    onClick,
    epic,
  }: {
    workItem: WorkItem;
    onClick: () => void;
    epic?: Epic;
  }) => (
    <div data-testid={`kanban-card-${workItem.id}`}>
      <button type="button" onClick={onClick}>
        {workItem.title}
      </button>
      {epic && <span data-testid="epic-tag">{epic.title}</span>}
    </div>
  ),
}));

describe('KanbanColumn', () => {
  const createMockWorkItem = (
    id: string,
    title: string,
    status: WorkItemStatus,
  ): WorkItem => ({
    id,
    planId: 'plan-123',
    title,
    status,
    priority: WorkItemPriority.Medium,
    body: 'Body content',
    acceptanceCriteria: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  it('should display status label in column header', () => {
    const onCardClick = vi.fn();

    render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('should display work item count badge', () => {
    const onCardClick = vi.fn();
    const mockWorkItems = [
      createMockWorkItem('wi-1', 'Work Item 1', WorkItemStatus.Ready),
      createMockWorkItem('wi-2', 'Work Item 2', WorkItemStatus.Ready),
      createMockWorkItem('wi-3', 'Work Item 3', WorkItemStatus.Ready),
    ];

    render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={mockWorkItems}
        onCardClick={onCardClick}
      />,
    );

    const countBadge = screen.getByLabelText(/3 work items in Ready status/i);
    expect(countBadge).toBeInTheDocument();
    expect(countBadge).toHaveTextContent('3');
  });

  it('should display zero count for empty column', () => {
    const onCardClick = vi.fn();

    render(
      <KanbanColumn
        status={WorkItemStatus.InProgress}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const countBadge = screen.getByLabelText(
      /0 work items in In Progress status/i,
    );
    expect(countBadge).toBeInTheDocument();
    expect(countBadge).toHaveTextContent('0');
  });

  it('should render all work items in the column', () => {
    const onCardClick = vi.fn();
    const mockWorkItems = [
      createMockWorkItem('wi-1', 'First Work Item', WorkItemStatus.Draft),
      createMockWorkItem('wi-2', 'Second Work Item', WorkItemStatus.Draft),
    ];

    render(
      <KanbanColumn
        status={WorkItemStatus.Draft}
        workItems={mockWorkItems}
        onCardClick={onCardClick}
      />,
    );

    expect(screen.getByTestId('kanban-card-wi-1')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-card-wi-2')).toBeInTheDocument();
    expect(screen.getByText('First Work Item')).toBeInTheDocument();
    expect(screen.getByText('Second Work Item')).toBeInTheDocument();
  });

  it('should display empty state when no work items', () => {
    const onCardClick = vi.fn();

    render(
      <KanbanColumn
        status={WorkItemStatus.Completed}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    expect(screen.getByText('No items')).toBeInTheDocument();
    expect(
      screen.getByText(
        /Work items will appear here when they are in Completed status/i,
      ),
    ).toBeInTheDocument();
  });

  it('should call onCardClick when a card is clicked', async () => {
    const user = userEvent.setup();
    const onCardClick = vi.fn();
    const mockWorkItems = [
      createMockWorkItem('wi-123', 'Clickable Work Item', WorkItemStatus.Ready),
    ];

    render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={mockWorkItems}
        onCardClick={onCardClick}
      />,
    );

    const cardButton = screen.getByRole('button', {
      name: 'Clickable Work Item',
    });
    await user.click(cardButton);

    expect(onCardClick).toHaveBeenCalledTimes(1);
    expect(onCardClick).toHaveBeenCalledWith('wi-123');
  });

  it('should apply correct color styling for Draft status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Draft}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-gray-50.border-gray-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-gray-200.text-gray-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for Ready status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-blue-50.border-blue-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-blue-200.text-blue-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for InProgress status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.InProgress}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-yellow-50.border-yellow-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-yellow-200.text-yellow-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for Completed status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Completed}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-green-50.border-green-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-green-200.text-green-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for Failed status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Failed}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-red-50.border-red-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-red-200.text-red-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for Blocked status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Blocked}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-orange-50.border-orange-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-orange-200.text-orange-800');
    expect(badge).toBeInTheDocument();
  });

  it('should apply correct color styling for Cancelled status', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Cancelled}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.bg-gray-50.border-gray-300');
    expect(header).toBeInTheDocument();

    const badge = container.querySelector('.bg-gray-200.text-gray-800');
    expect(badge).toBeInTheDocument();
  });

  it('should have fixed width (w-72 = 280px)', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const column = container.querySelector('.w-72');
    expect(column).toBeInTheDocument();
    expect(column).toHaveClass('flex-shrink-0'); // Prevent shrinking
  });

  it('should have sticky column header', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const header = container.querySelector('.sticky.top-0');
    expect(header).toBeInTheDocument();
  });

  it('should have scrollable column body', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const body = container.querySelector('.overflow-y-auto');
    expect(body).toBeInTheDocument();
    expect(body).toHaveClass('flex-1'); // Takes remaining space
  });

  it('should render multiple work items with proper spacing', () => {
    const onCardClick = vi.fn();
    const mockWorkItems = [
      createMockWorkItem('wi-1', 'Item 1', WorkItemStatus.InProgress),
      createMockWorkItem('wi-2', 'Item 2', WorkItemStatus.InProgress),
      createMockWorkItem('wi-3', 'Item 3', WorkItemStatus.InProgress),
    ];

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.InProgress}
        workItems={mockWorkItems}
        onCardClick={onCardClick}
      />,
    );

    // Check for space-y-3 container (proper spacing between cards)
    const cardsContainer = container.querySelector('.space-y-3');
    expect(cardsContainer).toBeInTheDocument();

    // Verify all cards are rendered
    expect(screen.getByTestId('kanban-card-wi-1')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-card-wi-2')).toBeInTheDocument();
    expect(screen.getByTestId('kanban-card-wi-3')).toBeInTheDocument();
  });

  it('should handle single work item correctly', () => {
    const onCardClick = vi.fn();
    const mockWorkItems = [
      createMockWorkItem('wi-solo', 'Solo Item', WorkItemStatus.Blocked),
    ];

    render(
      <KanbanColumn
        status={WorkItemStatus.Blocked}
        workItems={mockWorkItems}
        onCardClick={onCardClick}
      />,
    );

    const countBadge = screen.getByLabelText(/1 work items in Blocked status/i);
    expect(countBadge).toHaveTextContent('1');

    expect(screen.getByTestId('kanban-card-wi-solo')).toBeInTheDocument();
    expect(screen.getByText('Solo Item')).toBeInTheDocument();

    // Empty state should NOT be shown
    expect(screen.queryByText('No items')).not.toBeInTheDocument();
  });

  it('should maintain full height layout', () => {
    const onCardClick = vi.fn();

    const { container } = render(
      <KanbanColumn
        status={WorkItemStatus.Ready}
        workItems={[]}
        onCardClick={onCardClick}
      />,
    );

    const column = container.querySelector('.h-full');
    expect(column).toBeInTheDocument();
    expect(column).toHaveClass('flex', 'flex-col'); // Flex column layout
  });

  // Task 5.3: Virtualization Tests
  describe('Virtualization', () => {
    const createMockEpic = (id: string, title: string): Epic => ({
      id,
      planId: 'plan-123',
      title,
      order: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    it('should not virtualize with fewer than 50 items', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = Array.from({ length: 40 }, (_, i) =>
        createMockWorkItem(`wi-${i}`, `Work Item ${i}`, WorkItemStatus.Ready),
      );

      const { container } = render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          onCardClick={onCardClick}
        />,
      );

      // Should use standard rendering (space-y-3 container)
      const standardContainer = container.querySelector('.space-y-3');
      expect(standardContainer).toBeInTheDocument();

      // Should NOT have virtualization container (relative positioning)
      const virtualContainer = container.querySelector(
        '.relative[style*="height"]',
      );
      expect(virtualContainer).not.toBeInTheDocument();
    });

    it('should virtualize with 50 or more items', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = Array.from({ length: 50 }, (_, i) =>
        createMockWorkItem(`wi-${i}`, `Work Item ${i}`, WorkItemStatus.Ready),
      );

      const { container } = render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          onCardClick={onCardClick}
        />,
      );

      // Should have virtualization container with computed height
      const virtualContainer = container.querySelector(
        '.relative[style*="height"]',
      );
      expect(virtualContainer).toBeInTheDocument();

      // Should NOT use standard rendering container
      const standardContainer = container.querySelector('.space-y-3');
      expect(standardContainer).not.toBeInTheDocument();
    });

    it('should virtualize with 100+ items', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = Array.from({ length: 120 }, (_, i) =>
        createMockWorkItem(`wi-${i}`, `Work Item ${i}`, WorkItemStatus.Ready),
      );

      const { container } = render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          onCardClick={onCardClick}
        />,
      );

      // Should have virtualization container
      const virtualContainer = container.querySelector(
        '.relative[style*="height"]',
      );
      expect(virtualContainer).toBeInTheDocument();
    });

    it('should pass epic data to cards when provided', () => {
      const onCardClick = vi.fn();
      const mockEpics = [
        createMockEpic('epic-1', 'Phase 1: Foundation'),
        createMockEpic('epic-2', 'Phase 2: Core Features'),
      ];
      const mockWorkItems = [
        createMockWorkItem('wi-1', 'Work Item 1', WorkItemStatus.Ready),
        createMockWorkItem('wi-2', 'Work Item 2', WorkItemStatus.Ready),
      ];
      const item1 = mockWorkItems[0];
      const item2 = mockWorkItems[1];
      if (item1) item1.epicId = 'epic-1';
      if (item2) item2.epicId = 'epic-2';

      render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          epics={mockEpics}
          onCardClick={onCardClick}
        />,
      );

      // Epic tags should be rendered
      const epicTags = screen.getAllByTestId('epic-tag');
      expect(epicTags).toHaveLength(2);
      expect(epicTags[0]).toHaveTextContent('Phase 1: Foundation');
      expect(epicTags[1]).toHaveTextContent('Phase 2: Core Features');
    });

    it('should handle work items without epic references', () => {
      const onCardClick = vi.fn();
      const mockEpics = [createMockEpic('epic-1', 'Phase 1: Foundation')];
      const mockWorkItems = [
        createMockWorkItem(
          'wi-1',
          'Work Item without Epic',
          WorkItemStatus.Ready,
        ),
      ];

      render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          epics={mockEpics}
          onCardClick={onCardClick}
        />,
      );

      // Should render card without epic tag
      expect(screen.getByTestId('kanban-card-wi-1')).toBeInTheDocument();
      expect(screen.queryByTestId('epic-tag')).not.toBeInTheDocument();
    });

    it('should apply max-height constraint for scrollability', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = Array.from({ length: 60 }, (_, i) =>
        createMockWorkItem(`wi-${i}`, `Work Item ${i}`, WorkItemStatus.Ready),
      );

      const { container } = render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          onCardClick={onCardClick}
        />,
      );

      // Column body should have max-height constraint
      const columnBody = container.querySelector(
        '.max-h-\\[calc\\(100vh-200px\\)\\]',
      );
      expect(columnBody).toBeInTheDocument();
    });

    it('should use custom renderCard prop when provided', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = [
        createMockWorkItem('wi-1', 'Custom Rendered', WorkItemStatus.Ready),
      ];
      const customRenderCard = vi.fn((workItem: WorkItem) => (
        <div data-testid={`custom-card-${workItem.id}`}>{workItem.title}</div>
      ));

      render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          onCardClick={onCardClick}
          renderCard={customRenderCard}
        />,
      );

      // Custom render function should be called
      expect(customRenderCard).toHaveBeenCalledWith(mockWorkItems[0], 0);
      expect(screen.getByTestId('custom-card-wi-1')).toBeInTheDocument();
    });

    it('should handle empty epics array gracefully', () => {
      const onCardClick = vi.fn();
      const mockWorkItems = [
        createMockWorkItem('wi-1', 'Work Item 1', WorkItemStatus.Ready),
      ];
      const item = mockWorkItems[0];
      if (item) {
        item.epicId = 'epic-123';
      }

      render(
        <KanbanColumn
          status={WorkItemStatus.Ready}
          workItems={mockWorkItems}
          epics={[]}
          onCardClick={onCardClick}
        />,
      );

      // Should render card without epic tag (epic not found)
      expect(screen.getByTestId('kanban-card-wi-1')).toBeInTheDocument();
      expect(screen.queryByTestId('epic-tag')).not.toBeInTheDocument();
    });
  });
});
