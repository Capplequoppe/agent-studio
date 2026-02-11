import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkItemPriority } from '../../../api/types';
import type { UnblockedWorkItem } from '../../../utils/priority-sort';
import { UnblockedItemsWidget } from '../UnblockedItemsWidget';

// Mock the API endpoint
vi.mock('../../../api/endpoints/plans', () => ({
  getUnblockedItems: vi.fn(),
}));

// Mock the hooks
vi.mock('../../../api/hooks/useWorkItems', () => ({
  useWorkItem: vi.fn(),
}));

vi.mock('../../../api/hooks/useEpics', () => ({
  useEpics: vi.fn(),
}));

// Mock WorkItemDetail component
vi.mock('../../planning/WorkItemDetail', () => ({
  WorkItemDetail: vi.fn(() => <div>Work Item Detail Modal</div>),
}));

const mockGetUnblockedItems = await import('../../../api/endpoints/plans').then(
  (m) => m.getUnblockedItems,
);

const mockUseWorkItem = await import('../../../api/hooks/useWorkItems').then(
  (m) => m.useWorkItem,
);

const mockUseEpics = await import('../../../api/hooks/useEpics').then(
  (m) => m.useEpics,
);

const MockWorkItemDetail = await import('../../planning/WorkItemDetail').then(
  (m) => m.WorkItemDetail,
);

// Test wrapper with providers
function TestWrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
}

function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: TestWrapper });
}

describe('UnblockedItemsWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    vi.mocked(mockUseWorkItem).mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      error: null,
    } as never);

    vi.mocked(mockUseEpics).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
    } as never);
  });

  const mockUnblockedItems: UnblockedWorkItem[] = [
    {
      id: '1',
      title: 'Critical Task',
      planId: 'plan-1',
      planName: 'Planning Bounded Context',
      priority: WorkItemPriority.Critical,
      status: 'ready',
    },
    {
      id: '2',
      title: 'High Task',
      planId: 'plan-1',
      planName: 'Planning Bounded Context',
      priority: WorkItemPriority.High,
      status: 'ready',
    },
    {
      id: '3',
      title: 'Medium Task',
      planId: 'plan-2',
      planName: 'Frontend Development',
      priority: WorkItemPriority.Medium,
      status: 'draft',
    },
  ];

  describe('Rendering', () => {
    it('should display loading skeleton initially', () => {
      vi.mocked(mockGetUnblockedItems).mockImplementation(
        () => new Promise(() => {}),
      );

      renderWithProviders(<UnblockedItemsWidget />);

      // Check for skeleton elements (using aria-hidden for accessibility)
      const skeletonElements = screen.getAllByRole('generic', { hidden: true });
      expect(skeletonElements.length).toBeGreaterThan(0);
    });

    it('should display widget title with count badge', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Ready to Work On')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
      });
    });

    it('should display unblocked work items', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
        expect(screen.getByText('High Task')).toBeInTheDocument();
        expect(screen.getByText('Medium Task')).toBeInTheDocument();
      });
    });

    it('should display plan names for each item', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const planNames = screen.getAllByText('Planning Bounded Context');
        expect(planNames.length).toBeGreaterThan(0);
        expect(screen.getByText('Frontend Development')).toBeInTheDocument();
      });
    });

    it('should display "View All" link', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const viewAllLink = screen.getByRole('link', { name: /view all/i });
        expect(viewAllLink).toHaveAttribute(
          'href',
          '/plans/work-items?status=ready&blocked=false',
        );
      });
    });

    it('should display refresh button', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const refreshButton = screen.getByRole('button', {
          name: /refresh unblocked items/i,
        });
        expect(refreshButton).toBeInTheDocument();
      });
    });
  });

  describe('Empty State', () => {
    it('should display empty state when no unblocked items', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue([]);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(
          screen.getByText('All tasks are blocked or complete!'),
        ).toBeInTheDocument();
        expect(
          screen.getByText('Great job staying on top of dependencies.'),
        ).toBeInTheDocument();
      });
    });

    it('should display checkmark icon in empty state', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue([]);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('✅')).toBeInTheDocument();
      });
    });
  });

  describe('Priority Sorting', () => {
    it('should sort items by priority (critical first)', async () => {
      const unsortedItems: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Low Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Low,
          status: 'ready',
        },
        {
          id: '2',
          title: 'Critical Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Critical,
          status: 'ready',
        },
        {
          id: '3',
          title: 'High Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.High,
          status: 'ready',
        },
      ];

      vi.mocked(mockGetUnblockedItems).mockResolvedValue(unsortedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const items = screen.getAllByRole('button', {
          name: /open work item/i,
        });
        expect(items).toHaveLength(3);
      });

      // Verify order by checking text content
      const itemTexts = screen
        .getAllByRole('button', { name: /open work item/i })
        .map((el) => el.textContent);

      expect(itemTexts[0]).toContain('Critical Task');
      expect(itemTexts[1]).toContain('High Task');
      expect(itemTexts[2]).toContain('Low Task');
    });

    it('should limit display to 10 items', async () => {
      const manyItems: UnblockedWorkItem[] = Array.from(
        { length: 15 },
        (_, i) => ({
          id: `${i + 1}`,
          title: `Task ${i + 1}`,
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Medium,
          status: 'ready',
        }),
      );

      vi.mocked(mockGetUnblockedItems).mockResolvedValue(manyItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const items = screen.getAllByRole('button', {
          name: /open work item/i,
        });
        expect(items).toHaveLength(10);
      });

      // Count badge should show 10 (not 15)
      expect(screen.getByText('10')).toBeInTheDocument();
    });
  });

  describe('Refresh Functionality', () => {
    it('should refetch data when refresh button is clicked', async () => {
      const user = userEvent.setup();
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      // Clear mock calls
      vi.mocked(mockGetUnblockedItems).mockClear();

      // Click refresh button
      const refreshButton = screen.getByRole('button', {
        name: /refresh unblocked items/i,
      });
      await user.click(refreshButton);

      await waitFor(() => {
        expect(mockGetUnblockedItems).toHaveBeenCalledTimes(1);
      });
    });

    it('should disable refresh button while fetching', async () => {
      const user = userEvent.setup();
      let resolvePromise: ((value: UnblockedWorkItem[]) => void) | undefined;
      const promise = new Promise<UnblockedWorkItem[]>((resolve) => {
        resolvePromise = resolve;
      });

      vi.mocked(mockGetUnblockedItems).mockReturnValue(promise);

      renderWithProviders(<UnblockedItemsWidget />);

      // Wait for initial load to complete
      if (resolvePromise) {
        resolvePromise(mockUnblockedItems);
      }
      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      // Create new promise for refresh
      const refreshPromise = new Promise<UnblockedWorkItem[]>(() => {});
      vi.mocked(mockGetUnblockedItems).mockReturnValue(refreshPromise);

      // Click refresh
      const refreshButton = screen.getByRole('button', {
        name: /refresh unblocked items/i,
      });
      await user.click(refreshButton);

      // Button should be disabled
      expect(refreshButton).toBeDisabled();
    });
  });

  describe('Modal Integration', () => {
    it('should open modal when item is clicked', async () => {
      const user = userEvent.setup();
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      // Mock full work item data
      vi.mocked(mockUseWorkItem).mockReturnValue({
        data: {
          id: '1',
          planId: 'plan-1',
          title: 'Critical Task',
          body: 'Task description',
          status: 'ready',
          priority: WorkItemPriority.Critical,
          acceptanceCriteria: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        isLoading: false,
        isError: false,
        error: null,
      } as never);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      const itemButton = screen.getByRole('button', {
        name: /open work item: critical task/i,
      });
      await user.click(itemButton);

      // Modal should be visible
      await waitFor(() => {
        expect(screen.getByText('Work Item Detail Modal')).toBeInTheDocument();
      });
    });

    it('should pass correct props to WorkItemDetail modal', async () => {
      const user = userEvent.setup();
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      const mockFullWorkItem = {
        id: '1',
        planId: 'plan-1',
        title: 'Critical Task',
        body: 'Task description',
        status: 'ready',
        priority: WorkItemPriority.Critical,
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockEpicsList = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          description: 'Epic description',
          order: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      vi.mocked(mockUseWorkItem).mockReturnValue({
        data: mockFullWorkItem,
        isLoading: false,
        isError: false,
        error: null,
      } as never);

      vi.mocked(mockUseEpics).mockReturnValue({
        data: mockEpicsList,
        isLoading: false,
        isError: false,
        error: null,
      } as never);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      const itemButton = screen.getByRole('button', {
        name: /open work item: critical task/i,
      });
      await user.click(itemButton);

      await waitFor(() => {
        expect(MockWorkItemDetail).toHaveBeenCalledWith(
          expect.objectContaining({
            workItem: mockFullWorkItem,
            planId: 'plan-1',
            availableEpics: mockEpicsList,
            isOpen: true,
            onClose: expect.any(Function),
          }),
          expect.anything(),
        );
      });
    });

    it('should not render modal if work item data is not loaded', async () => {
      const user = userEvent.setup();
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      // Mock work item not loaded yet
      vi.mocked(mockUseWorkItem).mockReturnValue({
        data: null,
        isLoading: true,
        isError: false,
        error: null,
      } as never);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      const itemButton = screen.getByRole('button', {
        name: /open work item: critical task/i,
      });
      await user.click(itemButton);

      // Modal should not be rendered until data loads
      await waitFor(() => {
        expect(
          screen.queryByText('Work Item Detail Modal'),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have accessible refresh button', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const refreshButton = screen.getByRole('button', {
          name: /refresh unblocked items/i,
        });
        expect(refreshButton).toHaveAttribute('aria-label');
        expect(refreshButton).toHaveAttribute('title');
      });
    });

    it('should have keyboard-accessible work item cards', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        const items = screen.getAllByRole('button', {
          name: /open work item/i,
        });
        for (const item of items) {
          // Button elements are inherently focusable
          expect(item.tagName).toBe('BUTTON');
        }
      });
    });
  });

  describe('Mobile Responsive', () => {
    it('should render widget container with responsive classes', async () => {
      vi.mocked(mockGetUnblockedItems).mockResolvedValue(mockUnblockedItems);

      const { container } = renderWithProviders(<UnblockedItemsWidget />);

      await waitFor(() => {
        expect(screen.getByText('Critical Task')).toBeInTheDocument();
      });

      const widgetContainer = container.querySelector('.rounded-lg');
      expect(widgetContainer).toHaveClass('bg-white');
      expect(widgetContainer).toHaveClass('border');
    });
  });
});
