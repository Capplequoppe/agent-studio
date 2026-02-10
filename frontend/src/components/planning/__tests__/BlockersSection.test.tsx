import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { BlockersSection } from '../BlockersSection';

// Mock the hooks
const mockUseWorkItemBlockers = vi.fn();
const mockUseDependencyGraph = vi.fn();

vi.mock('../../../api/hooks/useDependencies', () => ({
  useWorkItemBlockers: () => mockUseWorkItemBlockers(),
  useDependencyGraph: () => mockUseDependencyGraph(),
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

const mockBlockerWorkItem: WorkItem = {
  id: 'wi-blocker-1',
  planId: 'plan-1',
  title: 'Blocker Work Item',
  status: WorkItemStatus.InProgress,
  priority: WorkItemPriority.High,
  body: 'Blocker description',
  acceptanceCriteria: [],
  createdAt: new Date('2026-02-01T10:00:00Z'),
  updatedAt: new Date('2026-02-01T10:00:00Z'),
};

const mockTransitiveBlocker: WorkItem = {
  id: 'wi-blocker-2',
  planId: 'plan-1',
  title: 'Transitive Blocker Work Item',
  status: WorkItemStatus.Draft,
  priority: WorkItemPriority.Medium,
  body: 'Transitive blocker description',
  acceptanceCriteria: [],
  createdAt: new Date('2026-02-01T10:00:00Z'),
  updatedAt: new Date('2026-02-01T10:00:00Z'),
};

const mockDependencyGraph = {
  nodes: [
    { id: 'wi-1', title: 'Work Item 1', status: 'draft', isBlocked: true },
    {
      id: 'wi-blocker-1',
      title: 'Blocker Work Item',
      status: 'in_progress',
      isBlocked: false,
    },
    {
      id: 'wi-blocker-2',
      title: 'Transitive Blocker Work Item',
      status: 'draft',
      isBlocked: false,
    },
  ],
  edges: [
    { fromId: 'wi-1', toId: 'wi-blocker-1' }, // Direct dependency
    { fromId: 'wi-blocker-1', toId: 'wi-blocker-2' }, // Transitive dependency
  ],
};

describe('BlockersSection', () => {
  describe('Blocked State', () => {
    it('should render blocked status with direct blocker', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText(/Blocked by 1 item/)).toBeInTheDocument();
      });

      expect(screen.getByText('Blocker Work Item')).toBeInTheDocument();
      expect(
        screen.getByText('Complete these work items to unblock this task:'),
      ).toBeInTheDocument();
    });

    it('should render blocked status with multiple blockers', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem, mockTransitiveBlocker],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText(/Blocked by 1 item/)).toBeInTheDocument();
      });

      // Should show direct blocker
      expect(screen.getByText('Blocker Work Item')).toBeInTheDocument();

      // Should show transitive blocker toggle
      expect(
        screen.getByText(/View all blockers in chain/),
      ).toBeInTheDocument();
    });

    it('should show transitive blockers when expanded', async () => {
      const user = userEvent.setup();

      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem, mockTransitiveBlocker],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText(/Blocked by 1 item/)).toBeInTheDocument();
      });

      // Initially transitive blocker not visible
      expect(
        screen.queryByText('Transitive Blocker Work Item'),
      ).not.toBeInTheDocument();

      // Click expand button
      const expandButton = screen.getByText(/View all blockers in chain/);
      await user.click(expandButton);

      // Transitive blocker now visible
      await waitFor(() => {
        expect(
          screen.getByText('Transitive Blocker Work Item'),
        ).toBeInTheDocument();
      });

      // Should show depth indicator
      expect(screen.getByText(/level 1 blocker/)).toBeInTheDocument();

      // Button text changes to "Hide"
      expect(screen.getByText(/Hide/)).toBeInTheDocument();
    });

    it('should call onNavigateToWorkItem when blocker is clicked', async () => {
      const user = userEvent.setup();
      const onNavigate = vi.fn();

      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(
        <BlockersSection
          planId="plan-1"
          workItemId="wi-1"
          onNavigateToWorkItem={onNavigate}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('Blocker Work Item')).toBeInTheDocument();
      });

      const blockerButton = screen.getByText('Blocker Work Item');
      await user.click(blockerButton);

      expect(onNavigate).toHaveBeenCalledWith('wi-blocker-1');
    });
  });

  describe('Unblocked State', () => {
    it('should render unblocked status when no blockers', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: { nodes: [], edges: [] },
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText('No blockers')).toBeInTheDocument();
      });

      expect(
        screen.getByText('This work item is ready to start.'),
      ).toBeInTheDocument();

      // Should not show blocker list
      expect(
        screen.queryByText('Complete these work items to unblock this task:'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should render loading skeleton while fetching data', () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: undefined,
        isLoading: true,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: undefined,
        isLoading: true,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      // Should show loading skeleton
      const skeletons = document.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('Depth Calculation', () => {
    it('should calculate correct depth for direct blocker', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText('Blocker Work Item')).toBeInTheDocument();
      });

      // Direct blocker should not show depth indicator
      expect(screen.queryByText(/level 0 blocker/)).not.toBeInTheDocument();
    });

    it('should calculate correct depth for transitive blocker', async () => {
      const user = userEvent.setup();

      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem, mockTransitiveBlocker],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText(/Blocked by 1 item/)).toBeInTheDocument();
      });

      // Expand transitive blockers
      const expandButton = screen.getByText(/View all blockers in chain/);
      await user.click(expandButton);

      await waitFor(() => {
        expect(
          screen.getByText('Transitive Blocker Work Item'),
        ).toBeInTheDocument();
      });

      // Transitive blocker should show depth 1
      expect(screen.getByText(/level 1 blocker/)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should render with proper ARIA attributes', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: { nodes: [], edges: [] },
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText('No blockers')).toBeInTheDocument();
      });

      // Emoji should have aria-hidden
      const emojis = document.querySelectorAll('[aria-hidden="true"]');
      expect(emojis.length).toBeGreaterThan(0);
    });

    it('should have focusable buttons with proper focus indicators', async () => {
      mockUseWorkItemBlockers.mockReturnValue({
        data: [mockBlockerWorkItem],
        isLoading: false,
      });
      mockUseDependencyGraph.mockReturnValue({
        data: mockDependencyGraph,
        isLoading: false,
      });

      renderWithClient(<BlockersSection planId="plan-1" workItemId="wi-1" />);

      await waitFor(() => {
        expect(screen.getByText('Blocker Work Item')).toBeInTheDocument();
      });

      const blockerButton = screen.getByText('Blocker Work Item');
      expect(blockerButton).toHaveClass('focus:outline-none', 'focus:ring-2');
    });
  });
});
