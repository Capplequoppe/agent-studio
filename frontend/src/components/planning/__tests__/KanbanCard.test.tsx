import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanCard } from '../KanbanCard';

// Mock PriorityBadge component
vi.mock('../PriorityBadge', () => ({
  PriorityBadge: ({ priority }: { priority: WorkItemPriority }) => (
    <span data-testid="priority-badge">{priority}</span>
  ),
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  CheckCircle: ({ className }: { className?: string }) => (
    <svg data-testid="check-circle-icon" className={className} />
  ),
  AlertTriangle: ({ className }: { className?: string }) => (
    <svg data-testid="alert-triangle-icon" className={className} />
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

  const createMockEpic = (overrides?: Partial<Epic>): Epic => ({
    id: 'epic-123',
    planId: 'plan-123',
    title: 'Test Epic',
    order: 1,
    createdAt: new Date('2026-01-10'),
    updatedAt: new Date('2026-01-15'),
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

  // Task 5.3: Enhanced Card Features
  describe('Enhanced card features', () => {
    it('should display epic tag when epic is provided', () => {
      const mockWorkItem = createMockWorkItem({ epicId: 'epic-123' });
      const mockEpic = createMockEpic({ title: 'Phase 1: Foundation' });
      const onClick = vi.fn();

      render(
        <KanbanCard
          workItem={mockWorkItem}
          epic={mockEpic}
          onClick={onClick}
        />,
      );

      expect(screen.getByText('Phase 1: Foundation')).toBeInTheDocument();
    });

    it('should not display epic tag when epic is not provided', () => {
      const mockWorkItem = createMockWorkItem();
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      expect(screen.queryByText(/Phase/)).not.toBeInTheDocument();
    });

    it('should display acceptance criteria count', () => {
      const mockWorkItem = createMockWorkItem({
        acceptanceCriteria: ['AC 1', 'AC 2', 'AC 3'],
      });
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByTestId('check-circle-icon')).toBeInTheDocument();
    });

    it('should display zero acceptance criteria count', () => {
      const mockWorkItem = createMockWorkItem({ acceptanceCriteria: [] });
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should display blocked indicator for blocked work items', () => {
      const mockWorkItem = createMockWorkItem({
        status: WorkItemStatus.Blocked,
      });
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      expect(screen.getByText('Blocked')).toBeInTheDocument();
      expect(screen.getByTestId('alert-triangle-icon')).toBeInTheDocument();
    });

    it('should not display blocked indicator for non-blocked work items', () => {
      const mockWorkItem = createMockWorkItem({
        status: WorkItemStatus.Ready,
      });
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      expect(screen.queryByText('Blocked')).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('alert-triangle-icon'),
      ).not.toBeInTheDocument();
    });

    it('should apply distinct styling for blocked cards', () => {
      const mockWorkItem = createMockWorkItem({
        status: WorkItemStatus.Blocked,
      });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.bg-orange-50');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass('border-orange-300');
    });

    it('should apply priority-based left border color - Low', () => {
      const mockWorkItem = createMockWorkItem({
        priority: WorkItemPriority.Low,
      });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.border-l-gray-300');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass('border-l-4');
    });

    it('should apply priority-based left border color - Medium', () => {
      const mockWorkItem = createMockWorkItem({
        priority: WorkItemPriority.Medium,
      });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.border-l-blue-500');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass('border-l-4');
    });

    it('should apply priority-based left border color - High', () => {
      const mockWorkItem = createMockWorkItem({
        priority: WorkItemPriority.High,
      });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.border-l-orange-500');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass('border-l-4');
    });

    it('should apply priority-based left border color - Critical', () => {
      const mockWorkItem = createMockWorkItem({
        priority: WorkItemPriority.Critical,
      });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.border-l-red-500');
      expect(card).toBeInTheDocument();
      expect(card).toHaveClass('border-l-4');
    });

    it('should display full title in tooltip on hover', () => {
      const longTitle = 'This is a very long title that needs truncation';
      const mockWorkItem = createMockWorkItem({ title: longTitle });
      const onClick = vi.fn();

      render(<KanbanCard workItem={mockWorkItem} onClick={onClick} />);

      const titleElement = screen.getByTitle(longTitle);
      expect(titleElement).toBeInTheDocument();
    });

    it('should apply hover scale effect', () => {
      const mockWorkItem = createMockWorkItem();
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard workItem={mockWorkItem} onClick={onClick} />,
      );

      const card = container.querySelector('.hover\\:scale-\\[1\\.02\\]');
      expect(card).toBeInTheDocument();
    });

    it('should apply dragging styles when isDragging is true', () => {
      const mockWorkItem = createMockWorkItem();
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard
          workItem={mockWorkItem}
          onClick={onClick}
          isDragging={true}
        />,
      );

      const card = container.querySelector('.shadow-lg.opacity-80.rotate-2');
      expect(card).toBeInTheDocument();
    });

    it('should display epic tag with purple styling', () => {
      const mockWorkItem = createMockWorkItem({ epicId: 'epic-123' });
      const mockEpic = createMockEpic({ title: 'Backend API' });
      const onClick = vi.fn();

      const { container } = render(
        <KanbanCard
          workItem={mockWorkItem}
          epic={mockEpic}
          onClick={onClick}
        />,
      );

      const epicTag = container.querySelector('.bg-purple-100.text-purple-800');
      expect(epicTag).toBeInTheDocument();
      expect(epicTag).toHaveTextContent('Backend API');
    });

    it('should handle all visual elements together', () => {
      const mockWorkItem = createMockWorkItem({
        title: 'Complex Work Item',
        status: WorkItemStatus.Blocked,
        priority: WorkItemPriority.Critical,
        acceptanceCriteria: ['AC 1', 'AC 2', 'AC 3', 'AC 4'],
        epicId: 'epic-123',
      });
      const mockEpic = createMockEpic({ title: 'Phase 5: Kanban' });
      const onClick = vi.fn();

      render(
        <KanbanCard
          workItem={mockWorkItem}
          epic={mockEpic}
          onClick={onClick}
        />,
      );

      // Title
      expect(screen.getByText('Complex Work Item')).toBeInTheDocument();
      // Priority badge
      expect(screen.getByTestId('priority-badge')).toHaveTextContent(
        'critical',
      );
      // Epic tag
      expect(screen.getByText('Phase 5: Kanban')).toBeInTheDocument();
      // Acceptance criteria count
      expect(screen.getByText('4')).toBeInTheDocument();
      // Blocked indicator
      expect(screen.getByText('Blocked')).toBeInTheDocument();
    });
  });
});
