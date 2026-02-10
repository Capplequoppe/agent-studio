import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useWorkItems } from '../../../api/hooks/useWorkItems';
import type { WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { KanbanBoardPage } from '../KanbanBoardPage';

// Mock hooks
vi.mock('../../../api/hooks/useWorkItems');
vi.mock('../../../api/hooks/useEpics', () => ({
  useEpics: () => ({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
  }),
}));
vi.mock('../../../components/planning/WorkItemDetail', () => ({
  WorkItemDetail: ({
    isOpen,
    onClose,
  }: {
    isOpen: boolean;
    onClose: () => void;
  }) =>
    isOpen ? (
      <div data-testid="work-item-modal">
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    ) : null,
}));

const mockUseWorkItems = vi.mocked(useWorkItems);

function renderKanbanBoardPage(
  planId = '123e4567-e89b-12d3-a456-426614174000',
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/plans/${planId}/kanban`]}>
        <Routes>
          <Route path="/plans/:id/kanban" element={<KanbanBoardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('KanbanBoardPage', () => {
  it('should display loading state while fetching work items', () => {
    mockUseWorkItems.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    const { container } = renderKanbanBoardPage();

    expect(screen.getByText('Kanban Board')).toBeInTheDocument();
    expect(
      screen.getByText('Visual workflow view of work items'),
    ).toBeInTheDocument();

    // Check for loading skeletons (aria-busy elements)
    const skeletons = container.querySelectorAll('[aria-busy="true"]');
    expect(skeletons.length).toBeGreaterThan(0);

    // Check for animate-pulse class (skeleton animation)
    const pulsingElements = container.querySelectorAll('.animate-pulse');
    expect(pulsingElements.length).toBeGreaterThan(0);
  });

  it('should display 7 status columns with correct labels', () => {
    const mockWorkItems: WorkItem[] = [];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Verify all 7 status columns are present
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('Ready')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Blocked')).toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('should display work items in correct status columns', () => {
    const mockWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Draft Work Item',
        status: WorkItemStatus.Draft,
        priority: WorkItemPriority.Medium,
        body: 'Body content',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-2',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Ready Work Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.High,
        body: 'Body content',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-3',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'In Progress Work Item',
        status: WorkItemStatus.InProgress,
        priority: WorkItemPriority.Critical,
        body: 'Body content',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Verify work items appear in correct columns
    expect(screen.getByText('Draft Work Item')).toBeInTheDocument();
    expect(screen.getByText('Ready Work Item')).toBeInTheDocument();
    expect(screen.getByText('In Progress Work Item')).toBeInTheDocument();
  });

  it('should display correct count badges for each column', () => {
    const mockWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Draft Item 1',
        status: WorkItemStatus.Draft,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-2',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Draft Item 2',
        status: WorkItemStatus.Draft,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-3',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Ready Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.High,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Find count badge for Draft column (2 items)
    const draftCountBadge = screen.getByLabelText(
      /2 work items in Draft status/i,
    );
    expect(draftCountBadge).toBeInTheDocument();
    expect(draftCountBadge).toHaveTextContent('2');

    // Find count badge for Ready column (1 item)
    const readyCountBadge = screen.getByLabelText(
      /1 work items in Ready status/i,
    );
    expect(readyCountBadge).toBeInTheDocument();
    expect(readyCountBadge).toHaveTextContent('1');

    // Find count badge for In Progress column (0 items)
    const inProgressCountBadge = screen.getByLabelText(
      /0 work items in In Progress status/i,
    );
    expect(inProgressCountBadge).toBeInTheDocument();
    expect(inProgressCountBadge).toHaveTextContent('0');
  });

  it('should display empty state for columns with no work items', () => {
    const mockWorkItems: WorkItem[] = [];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // All columns should show "No items"
    const noItemsMessages = screen.getAllByText('No items');
    expect(noItemsMessages).toHaveLength(7); // One for each status column
  });

  it('should open work item detail modal when card is clicked', async () => {
    const user = userEvent.setup();
    const mockWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Work Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: 'Body content',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Click on work item card
    const workItemButton = screen.getByRole('button', {
      name: /View work item: Test Work Item/i,
    });
    await user.click(workItemButton);

    // Verify modal is opened
    await waitFor(() => {
      expect(screen.getByTestId('work-item-modal')).toBeInTheDocument();
    });
  });

  it('should close work item detail modal when close is triggered', async () => {
    const user = userEvent.setup();
    const mockWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Work Item',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.Medium,
        body: 'Body content',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Open modal
    const workItemButton = screen.getByRole('button', {
      name: /View work item: Test Work Item/i,
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(screen.getByTestId('work-item-modal')).toBeInTheDocument();
    });

    // Close modal
    const closeButton = screen.getByRole('button', { name: 'Close' });
    await user.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('work-item-modal')).not.toBeInTheDocument();
    });
  });

  it('should throw error when work items fetch fails', () => {
    const mockError = new Error('Failed to fetch work items');

    mockUseWorkItems.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: mockError,
    } as ReturnType<typeof useWorkItems>);

    // Component throws error which should be caught by error boundary
    // We need to suppress console.error during this test
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    expect(() => renderKanbanBoardPage()).toThrow('Failed to fetch work items');

    consoleError.mockRestore();
  });

  it('should support horizontal scrolling with many columns', () => {
    const mockWorkItems: WorkItem[] = [];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    const { container } = renderKanbanBoardPage();

    // Find the scrollable container
    const scrollContainer = container.querySelector('.overflow-x-auto');
    expect(scrollContainer).toBeInTheDocument();
    expect(scrollContainer).toHaveClass('overflow-x-auto');

    // Find the flex container with min-w-max (enables horizontal scroll)
    const flexContainer = container.querySelector('.min-w-max');
    expect(flexContainer).toBeInTheDocument();
    expect(flexContainer).toHaveClass('min-w-max');
  });

  it('should render columns with fixed width (280px / w-72)', () => {
    const mockWorkItems: WorkItem[] = [];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    const { container } = renderKanbanBoardPage();

    // Find all column containers (w-72 = 280px)
    const columns = container.querySelectorAll('.w-72');
    expect(columns).toHaveLength(7); // 7 status columns
  });

  it('should display board with full-height layout', () => {
    const mockWorkItems: WorkItem[] = [];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    const { container } = renderKanbanBoardPage();

    // Main container should use flex-col and h-full
    const mainContainer = container.querySelector('.flex.flex-col.h-full');
    expect(mainContainer).toBeInTheDocument();

    // Board container should use flex-1 (fills remaining height)
    const boardContainer = container.querySelector(
      '.flex-1.border.border-gray-200',
    );
    expect(boardContainer).toBeInTheDocument();
  });

  it('should group work items by status correctly', () => {
    const mockWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Completed Item 1',
        status: WorkItemStatus.Completed,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-2',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Completed Item 2',
        status: WorkItemStatus.Completed,
        priority: WorkItemPriority.Medium,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-3',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Failed Item',
        status: WorkItemStatus.Failed,
        priority: WorkItemPriority.Low,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-4',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Blocked Item',
        status: WorkItemStatus.Blocked,
        priority: WorkItemPriority.High,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'wi-5',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Cancelled Item',
        status: WorkItemStatus.Cancelled,
        priority: WorkItemPriority.Low,
        body: 'Body',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    mockUseWorkItems.mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as ReturnType<typeof useWorkItems>);

    renderKanbanBoardPage();

    // Verify completed column has 2 items
    const completedCountBadge = screen.getByLabelText(
      /2 work items in Completed status/i,
    );
    expect(completedCountBadge).toHaveTextContent('2');

    // Verify failed column has 1 item
    const failedCountBadge = screen.getByLabelText(
      /1 work items in Failed status/i,
    );
    expect(failedCountBadge).toHaveTextContent('1');

    // Verify blocked column has 1 item
    const blockedCountBadge = screen.getByLabelText(
      /1 work items in Blocked status/i,
    );
    expect(blockedCountBadge).toHaveTextContent('1');

    // Verify cancelled column has 1 item
    const cancelledCountBadge = screen.getByLabelText(
      /1 work items in Cancelled status/i,
    );
    expect(cancelledCountBadge).toHaveTextContent('1');

    // Verify other columns are empty (0 items)
    const draftCountBadge = screen.getByLabelText(
      /0 work items in Draft status/i,
    );
    expect(draftCountBadge).toHaveTextContent('0');

    const readyCountBadge = screen.getByLabelText(
      /0 work items in Ready status/i,
    );
    expect(readyCountBadge).toHaveTextContent('0');

    const inProgressCountBadge = screen.getByLabelText(
      /0 work items in In Progress status/i,
    );
    expect(inProgressCountBadge).toHaveTextContent('0');
  });
});
