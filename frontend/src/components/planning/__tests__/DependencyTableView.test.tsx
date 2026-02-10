import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import type { DependencyGraphNode } from '../DependencyTableView';
import { DependencyTableView } from '../DependencyTableView';

describe('DependencyTableView', () => {
  const mockEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Foundation Setup',
      description: 'Initial setup tasks',
      order: 0,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
      planId: 'plan-1',
      title: 'Feature Development',
      description: 'Core features',
      order: 1,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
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
      acceptanceCriteria: ['Server running', 'Routes defined'],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-06'),
    },
    {
      id: 'wi-3',
      planId: 'plan-1',
      epicId: 'epic-2',
      title: 'Implement Auth',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.Medium,
      body: 'Add authentication',
      acceptanceCriteria: ['Login working', 'JWT tokens'],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-07'),
    },
  ];

  const mockNodes: DependencyGraphNode[] = [
    {
      workItem: mockWorkItems[0] as WorkItem,
      dependencies: [],
      blockers: [],
    },
    {
      workItem: mockWorkItems[1] as WorkItem,
      dependencies: [mockWorkItems[0] as WorkItem], // Depends on Database
      blockers: [], // Database is completed
    },
    {
      workItem: mockWorkItems[2] as WorkItem,
      dependencies: [mockWorkItems[1] as WorkItem], // Depends on API Server
      blockers: [mockWorkItems[1] as WorkItem], // API Server is in progress (blocks this)
    },
  ];

  const defaultProps = {
    nodes: mockNodes,
    epics: mockEpics,
    onWorkItemClick: vi.fn(),
    onAddDependency: vi.fn(),
    onRemoveDependency: vi.fn(),
  };

  it('renders table with all columns', () => {
    render(<DependencyTableView {...defaultProps} />);

    expect(screen.getByText('Work Item')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Priority')).toBeInTheDocument();
    expect(screen.getByText('Epic')).toBeInTheDocument();
    expect(screen.getByText('Depends On')).toBeInTheDocument();
    expect(screen.getByText('Blocked By')).toBeInTheDocument();
  });

  it('displays work item data in rows', () => {
    render(<DependencyTableView {...defaultProps} />);

    expect(screen.getByText('Setup Database')).toBeInTheDocument();
    expect(screen.getByText('Setup API Server')).toBeInTheDocument();
    expect(screen.getByText('Implement Auth')).toBeInTheDocument();
  });

  it('displays epic titles', () => {
    render(<DependencyTableView {...defaultProps} />);

    const epicCells = screen.getAllByText(
      /Foundation Setup|Feature Development/,
    );
    expect(epicCells.length).toBeGreaterThan(0);
  });

  it('shows dash for work items without epic', () => {
    const workItemWithoutEpic: WorkItem = {
      ...(mockWorkItems[0] as WorkItem),
    };
    // Remove epicId property (not set to undefined)
    const { epicId, ...rest } = workItemWithoutEpic;
    const finalWorkItem = rest as WorkItem;

    const nodesWithoutEpic: DependencyGraphNode[] = [
      {
        workItem: finalWorkItem,
        dependencies: [],
        blockers: [],
      },
    ];

    render(<DependencyTableView {...defaultProps} nodes={nodesWithoutEpic} />);

    // Epic column should show dash
    const rows = screen.getAllByRole('row');
    const dataRow = rows[1] as HTMLElement; // Skip header row
    expect(dataRow).toHaveTextContent('—');
  });

  it('displays dependency count', () => {
    render(<DependencyTableView {...defaultProps} />);

    const dependencyTexts = screen.getAllByText('1 dependency');
    expect(dependencyTexts.length).toBeGreaterThan(0);
  });

  it('displays blocker count in red for blocked items', () => {
    render(<DependencyTableView {...defaultProps} />);

    const blockerText = screen.getByText('1 blocker');
    expect(blockerText).toHaveClass('text-red-600', 'font-semibold');
  });

  it('expands dependencies list when clicking count', async () => {
    const user = userEvent.setup();
    render(<DependencyTableView {...defaultProps} />);

    const dependencyButtons = screen.getAllByText('1 dependency');
    await user.click(dependencyButtons[0] as HTMLElement);

    // Should show the dependency title in expanded list (multiple instances exist)
    await waitFor(() => {
      const databaseLinks = screen.getAllByText('Setup Database');
      expect(databaseLinks.length).toBeGreaterThan(1); // One in row, one in expanded list
    });
  });

  it('collapses dependencies list when clicking count again', async () => {
    const user = userEvent.setup();
    render(<DependencyTableView {...defaultProps} />);

    const dependencyButtons = screen.getAllByText('1 dependency');
    const firstButton = dependencyButtons[0] as HTMLElement;

    // Expand
    await user.click(firstButton);
    await waitFor(() => {
      const databaseLinks = screen.getAllByText('Setup Database');
      expect(databaseLinks.length).toBeGreaterThan(1); // One in row, one in expanded list
    });

    // Collapse
    await user.click(firstButton);
    await waitFor(() => {
      const databaseLinks = screen.getAllByText('Setup Database');
      expect(databaseLinks).toHaveLength(1); // Only in row
    });
  });

  it('calls onWorkItemClick when clicking work item title', async () => {
    const user = userEvent.setup();
    const onWorkItemClick = vi.fn();

    render(
      <DependencyTableView
        {...defaultProps}
        onWorkItemClick={onWorkItemClick}
      />,
    );

    const workItemButton = screen.getByRole('button', {
      name: 'Setup Database',
    });
    await user.click(workItemButton);

    expect(onWorkItemClick).toHaveBeenCalledWith('wi-1');
  });

  it('calls onWorkItemClick when clicking table row', async () => {
    const user = userEvent.setup();
    const onWorkItemClick = vi.fn();

    render(
      <DependencyTableView
        {...defaultProps}
        onWorkItemClick={onWorkItemClick}
      />,
    );

    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1] as HTMLElement; // Skip header row

    await user.click(firstDataRow);

    expect(onWorkItemClick).toHaveBeenCalledWith('wi-1');
  });

  it('calls onAddDependency when clicking Add Dependency button', async () => {
    const user = userEvent.setup();
    const onAddDependency = vi.fn();

    render(
      <DependencyTableView
        {...defaultProps}
        onAddDependency={onAddDependency}
      />,
    );

    const addButton = screen.getByRole('button', { name: 'Add Dependency' });
    await user.click(addButton);

    expect(onAddDependency).toHaveBeenCalledTimes(1);
  });

  it('sorts by work item title in ascending order', async () => {
    const user = userEvent.setup();
    render(<DependencyTableView {...defaultProps} />);

    const titleHeader = screen.getByText('Work Item');
    await user.click(titleHeader);

    // Get all rows after sorting
    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1] as HTMLElement;

    expect(
      within(firstDataRow).getByText('Implement Auth'),
    ).toBeInTheDocument();
  });

  it('sorts by work item title in descending order', async () => {
    const user = userEvent.setup();
    render(<DependencyTableView {...defaultProps} />);

    const titleHeader = screen.getByText('Work Item');

    // First click - ascending
    await user.click(titleHeader);

    // Second click - descending
    await user.click(titleHeader);

    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1] as HTMLElement;

    expect(
      within(firstDataRow).getByText('Setup Database'),
    ).toBeInTheDocument();
  });

  it('shows sort indicator on active column', async () => {
    const user = userEvent.setup();
    render(<DependencyTableView {...defaultProps} />);

    const titleHeader = screen.getByText('Work Item');
    await user.click(titleHeader);

    // Should show ascending indicator
    expect(screen.getByLabelText(/Sorted ascending/i)).toBeInTheDocument();
  });

  it('displays empty state when no nodes', () => {
    render(<DependencyTableView {...defaultProps} nodes={[]} />);

    expect(
      screen.getByText(/No work items yet. Create your first task!/i),
    ).toBeInTheDocument();
  });

  it('displays loading skeleton when loading', () => {
    render(<DependencyTableView {...defaultProps} isLoading={true} />);

    const skeletonRows = screen.getAllByRole('row').slice(1); // Skip header
    expect(skeletonRows.length).toBeGreaterThan(0);

    // Check for loading animation
    const firstCell = within(skeletonRows[0] as HTMLElement).getAllByRole(
      'cell',
    )[0] as HTMLElement;
    const skeleton = within(firstCell).getByRole('generic');
    expect(skeleton).toHaveClass('animate-pulse');
  });

  it('shows dependency in expanded list as clickable', async () => {
    const user = userEvent.setup();
    const onWorkItemClick = vi.fn();

    render(
      <DependencyTableView
        {...defaultProps}
        onWorkItemClick={onWorkItemClick}
      />,
    );

    // Expand dependencies for "Setup API Server" (wi-2)
    const dependencyButtons = screen.getAllByText('1 dependency');
    await user.click(dependencyButtons[0] as HTMLElement);

    // Click the dependency in the expanded list
    await waitFor(() => {
      const dependencyLinks = screen.getAllByText('Setup Database');
      // Find the clickable one in the expanded list
      const clickableLink = dependencyLinks.find(
        (el) => el.tagName === 'BUTTON',
      );
      expect(clickableLink).toBeDefined();
    });
  });

  it('displays plural "dependencies" for multiple dependencies', () => {
    const nodeWithMultipleDeps: DependencyGraphNode = {
      workItem: mockWorkItems[2] as WorkItem,
      dependencies: [
        mockWorkItems[0] as WorkItem,
        mockWorkItems[1] as WorkItem,
      ],
      blockers: [],
    };

    render(
      <DependencyTableView {...defaultProps} nodes={[nodeWithMultipleDeps]} />,
    );

    expect(screen.getByText('2 dependencies')).toBeInTheDocument();
  });

  it('displays plural "blockers" for multiple blockers', () => {
    const nodeWithMultipleBlockers: DependencyGraphNode = {
      workItem: mockWorkItems[2] as WorkItem,
      dependencies: [
        mockWorkItems[0] as WorkItem,
        mockWorkItems[1] as WorkItem,
      ],
      blockers: [mockWorkItems[0] as WorkItem, mockWorkItems[1] as WorkItem],
    };

    render(
      <DependencyTableView
        {...defaultProps}
        nodes={[nodeWithMultipleBlockers]}
      />,
    );

    expect(screen.getByText('2 blockers')).toBeInTheDocument();
  });

  it('shows item count in toolbar', () => {
    render(<DependencyTableView {...defaultProps} />);

    expect(screen.getByText('Dependencies (3 work items)')).toBeInTheDocument();
  });

  it('applies hover styles to table rows', () => {
    render(<DependencyTableView {...defaultProps} />);

    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1] as HTMLElement;

    expect(firstDataRow).toHaveClass('hover:bg-gray-50');
    expect(firstDataRow).toHaveClass('cursor-pointer');
  });
});
