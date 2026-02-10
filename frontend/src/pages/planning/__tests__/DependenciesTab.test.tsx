import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as useDependenciesModule from '../../../api/hooks/useDependencies';
import * as useEpicsModule from '../../../api/hooks/useEpics';
import * as useWorkItemsModule from '../../../api/hooks/useWorkItems';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { DependenciesTab } from '../DependenciesTab';

// Mock the hooks
vi.mock('../../../api/hooks/useDependencies');
vi.mock('../../../api/hooks/useEpics');
vi.mock('../../../api/hooks/useWorkItems');

// Mock WorkItemDetail component
vi.mock('../../../components/planning/WorkItemDetail', () => ({
  WorkItemDetail: ({
    workItem,
    epic,
    isOpen,
    onClose,
    planId,
    availableEpics,
    onNavigateToWorkItem,
  }: {
    workItem: WorkItem | null;
    epic?: Epic;
    isOpen: boolean;
    onClose: () => void;
    planId: string;
    availableEpics: Epic[];
    onNavigateToWorkItem?: (workItemId: string) => void;
  }) => (
    <div data-testid="work-item-detail">
      {isOpen && workItem && (
        <div>
          <h2>{workItem.title}</h2>
          <div data-testid="work-item-detail-content">
            <div>Status: {workItem.status}</div>
            <div>Priority: {workItem.priority}</div>
            {workItem.body && <div>Description: {workItem.body}</div>}
            {workItem.acceptanceCriteria.length > 0 && (
              <div>
                <div>Acceptance Criteria</div>
                {workItem.acceptanceCriteria.map((criterion) => (
                  <div key={criterion}>{criterion}</div>
                ))}
              </div>
            )}
            {epic && <div>Epic: {epic.title}</div>}
            <div>Plan ID: {planId}</div>
            <div>Available Epics: {availableEpics.length}</div>
            <button type="button" onClick={onClose}>
              Close modal
            </button>
            {onNavigateToWorkItem && (
              <button
                type="button"
                onClick={() => onNavigateToWorkItem('other-wi')}
              >
                Navigate to other work item
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  ),
}));

describe('DependenciesTab', () => {
  const mockEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Foundation Setup',
      description: 'Initial setup',
      order: 0,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
  ];

  const mockWorkItems: WorkItem[] = [
    {
      id: 'wi-1',
      planId: 'plan-1',
      epicId: 'epic-1',
      title: 'Setup Database',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.High,
      body: 'Configure database schema',
      acceptanceCriteria: ['Schema created', 'Migrations run'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-05'),
    },
    {
      id: 'wi-2',
      planId: 'plan-1',
      epicId: 'epic-1',
      title: 'Setup API Server',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.Critical,
      body: 'Create REST API',
      acceptanceCriteria: ['Server running'],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-06'),
    },
  ];

  const mockDependencyGraph = {
    nodes: [
      {
        id: 'wi-1',
        title: 'Setup Database',
        status: 'completed',
        isBlocked: false,
      },
      {
        id: 'wi-2',
        title: 'Setup API Server',
        status: 'in_progress',
        isBlocked: false,
      },
    ],
    edges: [
      {
        fromId: 'wi-1',
        toId: 'wi-2',
      },
    ],
  };

  function renderWithRouter(planId = 'plan-1') {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/plans/${planId}/dependencies`]}>
          <Routes>
            <Route
              path="/plans/:id/dependencies"
              element={<DependenciesTab />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    vi.spyOn(useDependenciesModule, 'useDependencyGraph').mockReturnValue({
      data: mockDependencyGraph,
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    vi.spyOn(useWorkItemsModule, 'useWorkItems').mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    vi.spyOn(useEpicsModule, 'useEpics').mockReturnValue({
      data: mockEpics,
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    vi.spyOn(useDependenciesModule, 'useAddDependency').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never);

    vi.spyOn(useDependenciesModule, 'useRemoveDependency').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never);
  });

  it('renders dependency table view', () => {
    renderWithRouter();

    expect(screen.getByText('Setup Database')).toBeInTheDocument();
    expect(screen.getByText('Setup API Server')).toBeInTheDocument();
  });

  it('fetches dependency graph with plan ID from route', () => {
    const useDependencyGraphSpy = vi.spyOn(
      useDependenciesModule,
      'useDependencyGraph',
    );

    renderWithRouter('plan-123');

    expect(useDependencyGraphSpy).toHaveBeenCalledWith('plan-123');
  });

  it('fetches work items with plan ID from route', () => {
    const useWorkItemsSpy = vi.spyOn(useWorkItemsModule, 'useWorkItems');

    renderWithRouter('plan-456');

    expect(useWorkItemsSpy).toHaveBeenCalledWith('plan-456');
  });

  it('fetches epics with plan ID from route', () => {
    const useEpicsSpy = vi.spyOn(useEpicsModule, 'useEpics');

    renderWithRouter('plan-789');

    expect(useEpicsSpy).toHaveBeenCalledWith('plan-789');
  });

  it('displays loading state while fetching data', () => {
    vi.spyOn(useDependenciesModule, 'useDependencyGraph').mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
    } as never);

    renderWithRouter();

    // Loading skeleton should be present
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('merges graph data with work item details', () => {
    renderWithRouter();

    // Check that full work item data is displayed
    expect(screen.getByText('Setup Database')).toBeInTheDocument();
    expect(screen.getByText('1 dependency')).toBeInTheDocument();
  });

  it('calculates dependencies correctly', () => {
    renderWithRouter();

    // wi-2 depends on wi-1
    expect(screen.getByText('1 dependency')).toBeInTheDocument();
  });

  it('opens work item detail modal on row click', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1] as HTMLElement; // Skip header

    await user.click(firstDataRow);

    // Modal should open with work item details via WorkItemDetail component
    await waitFor(() => {
      const workItemDetail = screen.getByTestId('work-item-detail');
      expect(workItemDetail).toBeInTheDocument();
      // Verify the modal content is rendered
      expect(
        screen.getByTestId('work-item-detail-content'),
      ).toBeInTheDocument();
    });
  });

  it('displays work item body in modal', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(
        screen.getByText('Description: Configure database schema'),
      ).toBeInTheDocument();
    });
  });

  it('displays acceptance criteria in modal', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(screen.getByText('Acceptance Criteria')).toBeInTheDocument();
      expect(screen.getByText('Schema created')).toBeInTheDocument();
      expect(screen.getByText('Migrations run')).toBeInTheDocument();
    });
  });

  it('closes work item modal when close button clicked', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    // Open modal
    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Close modal' }),
      ).toBeInTheDocument();
    });

    // Close modal
    const closeButton = screen.getByRole('button', { name: 'Close modal' });
    await user.click(closeButton);

    await waitFor(() => {
      // Work item detail content should no longer be visible
      expect(
        screen.queryByTestId('work-item-detail-content'),
      ).not.toBeInTheDocument();
    });
  });

  it('opens add dependency modal on button click', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    const addButton = screen.getByRole('button', { name: 'Add Dependency' });
    await user.click(addButton);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Add Dependency' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('From Work Item')).toBeInTheDocument();
      expect(
        screen.getByLabelText('Depends On (To Work Item)'),
      ).toBeInTheDocument();
    });
  });

  it('handles empty dependency graph', () => {
    vi.spyOn(useDependenciesModule, 'useDependencyGraph').mockReturnValue({
      data: { nodes: [], edges: [] },
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    vi.spyOn(useWorkItemsModule, 'useWorkItems').mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    renderWithRouter();

    expect(
      screen.getByText(/No work items yet. Create your first task!/i),
    ).toBeInTheDocument();
  });

  it('filters out null nodes when work item not found', () => {
    vi.spyOn(useDependenciesModule, 'useDependencyGraph').mockReturnValue({
      data: {
        nodes: [
          {
            id: 'non-existent-wi',
            title: 'Missing Work Item',
            status: 'ready',
            isBlocked: false,
          },
        ],
        edges: [],
      },
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    renderWithRouter();

    // Should not crash, and should show empty state
    expect(screen.queryByText('Missing Work Item')).not.toBeInTheDocument();
  });

  it('passes correct props to WorkItemDetail', async () => {
    const user = userEvent.setup();
    renderWithRouter('plan-123');

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      const content = screen.getByTestId('work-item-detail-content');
      expect(content).toBeInTheDocument();
      // Verify all props are passed correctly
      expect(screen.getByText('Plan ID: plan-123')).toBeInTheDocument();
      expect(screen.getByText('Available Epics: 1')).toBeInTheDocument();
      expect(screen.getByText('Epic: Foundation Setup')).toBeInTheDocument();
    });
  });

  it('handles work items without acceptance criteria', async () => {
    const workItemWithoutCriteria: WorkItem = {
      ...(mockWorkItems[0] as WorkItem),
      acceptanceCriteria: [],
    };

    vi.spyOn(useWorkItemsModule, 'useWorkItems').mockReturnValue({
      data: [workItemWithoutCriteria],
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(screen.queryByText('Acceptance Criteria')).not.toBeInTheDocument();
    });
  });

  it('handles work items without body', async () => {
    const workItemWithoutBody: WorkItem = {
      ...(mockWorkItems[0] as WorkItem),
      body: '',
    };

    vi.spyOn(useWorkItemsModule, 'useWorkItems').mockReturnValue({
      data: [workItemWithoutBody],
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(screen.queryByText('Description')).not.toBeInTheDocument();
    });
  });

  it('passes onNavigateToWorkItem callback to WorkItemDetail', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    // Open first work item modal
    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(
        screen.getByTestId('work-item-detail-content'),
      ).toBeInTheDocument();
    });

    // Click navigate button (would navigate to blocker in real implementation)
    const navigateButton = screen.getByRole('button', {
      name: 'Navigate to other work item',
    });
    await user.click(navigateButton);

    // Verify modal updates (in mock, it navigates to 'other-wi')
    await waitFor(() => {
      // The modal should still be open but content might change
      expect(screen.getByTestId('work-item-detail')).toBeInTheDocument();
    });
  });

  it('displays epic information in WorkItemDetail when work item has an epic', async () => {
    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      expect(screen.getByText('Epic: Foundation Setup')).toBeInTheDocument();
    });
  });

  it('does not pass epic prop when work item has no epic', async () => {
    const { epicId, ...workItemBase } = mockWorkItems[0] as WorkItem;
    const workItemWithoutEpic: WorkItem = workItemBase;

    vi.spyOn(useWorkItemsModule, 'useWorkItems').mockReturnValue({
      data: [workItemWithoutEpic],
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    const user = userEvent.setup();
    renderWithRouter();

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    await waitFor(() => {
      const content = screen.getByTestId('work-item-detail-content');
      expect(content).toBeInTheDocument();
      // Epic should not be shown
      expect(screen.queryByText(/Epic:/)).not.toBeInTheDocument();
    });
  });
});
