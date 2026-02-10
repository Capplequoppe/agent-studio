import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanCard } from '../KanbanCard';

// Mock PriorityBadge component
vi.mock('../PriorityBadge', () => ({
  PriorityBadge: ({ priority }: { priority: WorkItemPriority }) => (
    <span data-testid="priority-badge">{priority}</span>
  ),
}));

describe('KanbanCard', () => {
  const createMockWorkItem = (overrides?: Partial<WorkItem>): WorkItem => ({
    id: 'wi-123',
    planId: 'plan-123',
    title: 'Test Work Item',
    status: WorkItemStatus.Ready,
    priority: WorkItemPriority.Medium,
    body: 'Work item body content',
    acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
    createdAt: new Date('2026-01-15'),
    updatedAt: new Date('2026-01-20'),
    ...overrides,
  });

  it('should display work item title', () => {
    const mockWorkItem = createMockWorkItem({ title: 'Build Kanban Board' });
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    expect(screen.getByText('Build Kanban Board')).toBeInTheDocument();
  });

  it('should display priority badge', () => {
    const mockWorkItem = createMockWorkItem({
      priority: WorkItemPriority.High,
    });
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    const priorityBadge = screen.getByTestId('priority-badge');
    expect(priorityBadge).toBeInTheDocument();
    expect(priorityBadge).toHaveTextContent('high');
  });

  it('should call onClick when card is clicked', async () => {
    const user = userEvent.setup();
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    const cardButton = screen.getByRole('button', {
      name: /View work item: Test Work Item/i,
    });
    await user.click(cardButton);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should be keyboard accessible', async () => {
    const user = userEvent.setup();
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    const cardButton = screen.getByRole('button', {
      name: /View work item: Test Work Item/i,
    });

    // Tab to focus
    await user.tab();
    expect(cardButton).toHaveFocus();

    // Press Enter to activate
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);

    // Press Space to activate
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('should have proper aria-label for screen readers', () => {
    const mockWorkItem = createMockWorkItem({ title: 'Accessible Card Title' });
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    const cardButton = screen.getByRole('button', {
      name: 'View work item: Accessible Card Title',
    });
    expect(cardButton).toBeInTheDocument();
  });

  it('should truncate long titles with line-clamp', () => {
    const longTitle =
      'This is a very long work item title that should be truncated when displayed in the kanban card to maintain a consistent UI layout';
    const mockWorkItem = createMockWorkItem({ title: longTitle });
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const titleElement = container.querySelector('.line-clamp-2');
    expect(titleElement).toBeInTheDocument();
    expect(titleElement).toHaveTextContent(longTitle);
  });

  it('should apply hover styles', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector('.hover\\:shadow-md');
    expect(cardButton).toBeInTheDocument();
  });

  it('should have focus ring for accessibility', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector(
      '.focus\\:ring-2.focus\\:ring-blue-500',
    );
    expect(cardButton).toBeInTheDocument();
  });

  it('should render as a button element', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    const cardButton = screen.getByRole('button');
    expect(cardButton).toHaveAttribute('type', 'button');
  });

  it('should display different priority levels correctly', () => {
    const onClick = vi.fn();

    const { rerender } = render(
      <KanbanCard
        workItem={createMockWorkItem({ priority: WorkItemPriority.Low })}
        onClick={onClick}
      />,
    );

    expect(screen.getByTestId('priority-badge')).toHaveTextContent('low');

    rerender(
      <KanbanCard
        workItem={createMockWorkItem({ priority: WorkItemPriority.Medium })}
        onClick={onClick}
      />,
    );

    expect(screen.getByTestId('priority-badge')).toHaveTextContent('medium');

    rerender(
      <KanbanCard
        workItem={createMockWorkItem({ priority: WorkItemPriority.High })}
        onClick={onClick}
      />,
    );

    expect(screen.getByTestId('priority-badge')).toHaveTextContent('high');

    rerender(
      <KanbanCard
        workItem={createMockWorkItem({ priority: WorkItemPriority.Critical })}
        onClick={onClick}
      />,
    );

    expect(screen.getByTestId('priority-badge')).toHaveTextContent('critical');
  });

  it('should have white background with border', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector(
      '.bg-white.border.border-gray-200',
    );
    expect(cardButton).toBeInTheDocument();
  });

  it('should have rounded corners and shadow', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector('.rounded-lg.shadow-sm');
    expect(cardButton).toBeInTheDocument();
  });

  it('should have proper text alignment (left)', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector('.text-left');
    expect(cardButton).toBeInTheDocument();
  });

  it('should handle work items with no acceptance criteria', () => {
    const mockWorkItem = createMockWorkItem({ acceptanceCriteria: [] });
    const onClick = vi.fn();

    render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

    // Card should still render without errors
    expect(screen.getByText('Test Work Item')).toBeInTheDocument();
  });

  it('should be full width within its container', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    const cardButton = container.querySelector('.w-full');
    expect(cardButton).toBeInTheDocument();
  });

  it('should maintain consistent spacing and padding', () => {
    const mockWorkItem = createMockWorkItem();
    const onClick = vi.fn();

    const { container } = render(
      <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
    );

    // Card should have p-3 padding
    const cardButton = container.querySelector('.p-3');
    expect(cardButton).toBeInTheDocument();

    // Title should have mb-2 margin bottom
    const titleElement = container.querySelector('.mb-2');
    expect(titleElement).toBeInTheDocument();
  });
});
