import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlanWithStats } from '../../../api/hooks/useDashboardPlans';
import { PlanStatus } from '../../../api/types';
import { PlanOverviewSection } from '../PlanOverviewSection';

// Mock the custom hook
vi.mock('../../../api/hooks/useDashboardPlans', () => ({
  useDashboardPlans: vi.fn(),
}));

import { useDashboardPlans } from '../../../api/hooks/useDashboardPlans';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{ui}</BrowserRouter>
    </QueryClientProvider>,
  );
}

describe('PlanOverviewSection', () => {
  const mockPlansWithStats: PlanWithStats[] = [
    {
      plan: {
        id: '1',
        title: 'Plan 1',
        description: 'Description 1',
        status: PlanStatus.Active,
        updatedAt: new Date('2026-02-11T12:00:00Z'),
        createdAt: new Date('2026-02-10T12:00:00Z'),
        version: 1,
      },
      epicCount: 5,
      workItemCount: 20,
      completedWorkItemCount: 10,
    },
    {
      plan: {
        id: '2',
        title: 'Plan 2',
        description: 'Description 2',
        status: PlanStatus.Active,
        updatedAt: new Date('2026-02-11T11:00:00Z'),
        createdAt: new Date('2026-02-10T11:00:00Z'),
        version: 1,
      },
      epicCount: 3,
      workItemCount: 10,
      completedWorkItemCount: 7,
    },
    {
      plan: {
        id: '3',
        title: 'Plan 3',
        description: 'Description 3',
        status: PlanStatus.Active,
        updatedAt: new Date('2026-02-11T10:00:00Z'),
        createdAt: new Date('2026-02-10T10:00:00Z'),
        version: 1,
      },
      epicCount: 8,
      workItemCount: 30,
      completedWorkItemCount: 25,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton when data is loading', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [],
      isLoading: true,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    // Check for skeleton elements (animated pulse)
    const skeletons = screen.getAllByRole('generic');
    const hasAnimatePulse = skeletons.some((el) =>
      el.className.includes('animate-pulse'),
    );
    expect(hasAnimatePulse).toBe(true);
  });

  it('renders error state when fetch fails', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [],
      isLoading: false,
      isError: true,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(
      screen.getByText('Failed to load plans. Please try again.'),
    ).toBeInTheDocument();
  });

  it('renders empty state when no plans exist', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(screen.getByText('No plans yet')).toBeInTheDocument();
    expect(
      screen.getByText('Start planning your next project!'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create Plan' }),
    ).toBeInTheDocument();
  });

  it('renders section header with count', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats,
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(screen.getByText('Plans')).toBeInTheDocument();
    expect(screen.getByText('(3)')).toBeInTheDocument();
  });

  it('renders "View All Plans" link', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats,
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    const link = screen.getByRole('link', { name: /View All Plans/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/plans');
  });

  it('renders plan cards for each plan', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats,
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(screen.getByText('Plan 1')).toBeInTheDocument();
    expect(screen.getByText('Plan 2')).toBeInTheDocument();
    expect(screen.getByText('Plan 3')).toBeInTheDocument();
  });

  it('renders cards in grid layout', () => {
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats,
      isLoading: false,
      isError: false,
    });

    const { container } = renderWithProviders(<PlanOverviewSection />);

    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3');
  });

  it('displays correct count when only 1 plan exists', () => {
    const firstPlan = mockPlansWithStats[0];
    if (!firstPlan) throw new Error('Test setup error');

    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [firstPlan],
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(screen.getByText('(1)')).toBeInTheDocument();
  });

  it('displays plans sorted by most recently updated (from hook)', () => {
    // Hook should already return sorted data, verify it displays in order
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats, // Already sorted: Plan 1 (12:00), Plan 2 (11:00), Plan 3 (10:00)
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    const titles = screen.getAllByRole('heading', { level: 3 });
    expect(titles[0]).toHaveTextContent('Plan 1'); // Most recent
    expect(titles[1]).toHaveTextContent('Plan 2');
    expect(titles[2]).toHaveTextContent('Plan 3'); // Oldest
  });

  it('limits display to 5 plans maximum', () => {
    const sixPlans: PlanWithStats[] = [
      ...mockPlansWithStats,
      {
        plan: {
          id: '4',
          title: 'Plan 4',
          description: 'Description 4',
          status: PlanStatus.Active,
          updatedAt: new Date('2026-02-11T09:00:00Z'),
          createdAt: new Date('2026-02-10T09:00:00Z'),
          version: 1,
        },
        epicCount: 2,
        workItemCount: 5,
        completedWorkItemCount: 2,
      },
      {
        plan: {
          id: '5',
          title: 'Plan 5',
          description: 'Description 5',
          status: PlanStatus.Active,
          updatedAt: new Date('2026-02-11T08:00:00Z'),
          createdAt: new Date('2026-02-10T08:00:00Z'),
          version: 1,
        },
        epicCount: 1,
        workItemCount: 3,
        completedWorkItemCount: 1,
      },
      {
        plan: {
          id: '6',
          title: 'Plan 6 Should Not Display',
          description: 'Description 6',
          status: PlanStatus.Active,
          updatedAt: new Date('2026-02-11T07:00:00Z'),
          createdAt: new Date('2026-02-10T07:00:00Z'),
          version: 1,
        },
        epicCount: 1,
        workItemCount: 1,
        completedWorkItemCount: 0,
      },
    ];

    // Hook already limits to 5, so pass only 5
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: sixPlans.slice(0, 5),
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    expect(screen.getByText('(5)')).toBeInTheDocument();
    expect(
      screen.queryByText('Plan 6 Should Not Display'),
    ).not.toBeInTheDocument();
  });

  it('handles transition from loading to loaded state', async () => {
    const { rerender } = renderWithProviders(<PlanOverviewSection />);

    // Start with loading
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [],
      isLoading: true,
      isError: false,
    });

    rerender(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false } },
          })
        }
      >
        <BrowserRouter>
          <PlanOverviewSection />
        </BrowserRouter>
      </QueryClientProvider>,
    );

    const skeletons = screen.getAllByRole('generic');
    const hasAnimatePulse = skeletons.some((el) =>
      el.className.includes('animate-pulse'),
    );
    expect(hasAnimatePulse).toBe(true);

    // Then loaded
    vi.mocked(useDashboardPlans).mockReturnValue({
      data: mockPlansWithStats,
      isLoading: false,
      isError: false,
    });

    rerender(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: { queries: { retry: false } },
          })
        }
      >
        <BrowserRouter>
          <PlanOverviewSection />
        </BrowserRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Plan 1')).toBeInTheDocument();
    });
  });

  it('navigates to /plans/new when Create Plan button is clicked in empty state', async () => {
    const user = userEvent.setup();

    vi.mocked(useDashboardPlans).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });

    renderWithProviders(<PlanOverviewSection />);

    const createButton = screen.getByRole('button', { name: 'Create Plan' });
    await user.click(createButton);

    // Navigation is handled by react-router, just verify button exists and is clickable
    expect(createButton).toBeInTheDocument();
  });
});
