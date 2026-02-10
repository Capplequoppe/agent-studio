import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanColumn } from '../KanbanColumn';

// Mock KanbanCard component
vi.mock('../KanbanCard', () => ({
  KanbanCard: ({
    workItem,
    onClick,
  }: {
    workItem: WorkItem;
    onClick: () => void;
  }) => (
    <div data-testid={`kanban-card-${workItem.id}`}>
      <button type="button" onClick={onClick}>
        {workItem.title}
      </button>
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
});
