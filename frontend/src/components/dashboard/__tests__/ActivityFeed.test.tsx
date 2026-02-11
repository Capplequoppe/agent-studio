import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkItemStatus } from '../../../api/types';
import type { ActivityEvent } from '../../../api/types/activity';
import { ActivityFeed } from '../ActivityFeed';

// Mock API
const mockGetActivity = vi.fn();
vi.mock('../../../api/endpoints/plans', () => ({
  getActivity: () => mockGetActivity(),
}));

// Mock formatRelativeTime
vi.mock('../../../utils/formatters', () => ({
  formatRelativeTime: (date: Date) => {
    const now = new Date('2026-02-11T12:00:00Z');
    const diffHours = Math.floor((now.getTime() - date.getTime()) / 3600000);
    return `${diffHours} hours ago`;
  },
}));

describe('ActivityFeed', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const renderActivityFeed = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ActivityFeed />
        </BrowserRouter>
      </QueryClientProvider>,
    );
  };

  beforeEach(() => {
    queryClient.clear();
    vi.clearAllMocks();
  });

  const mockEvents: ActivityEvent[] = [
    {
      id: '1',
      workItemId: 'wi-1',
      workItemTitle: 'Today Event 1',
      planId: 'plan-1',
      planName: 'Plan A',
      oldStatus: WorkItemStatus.Ready,
      newStatus: WorkItemStatus.InProgress,
      timestamp: new Date('2026-02-11T10:00:00Z'), // 2 hours ago
    },
    {
      id: '2',
      workItemId: 'wi-2',
      workItemTitle: 'Today Event 2',
      planId: 'plan-1',
      planName: 'Plan A',
      oldStatus: WorkItemStatus.InProgress,
      newStatus: WorkItemStatus.Completed,
      timestamp: new Date('2026-02-11T08:00:00Z'), // 4 hours ago
    },
    {
      id: '3',
      workItemId: 'wi-3',
      workItemTitle: 'Yesterday Event',
      planId: 'plan-2',
      planName: 'Plan B',
      oldStatus: WorkItemStatus.Draft,
      newStatus: WorkItemStatus.Ready,
      timestamp: new Date('2026-02-10T10:00:00Z'), // Yesterday
    },
    {
      id: '4',
      workItemId: 'wi-4',
      workItemTitle: 'This Week Event',
      planId: 'plan-2',
      planName: 'Plan B',
      oldStatus: WorkItemStatus.Ready,
      newStatus: WorkItemStatus.Blocked,
      timestamp: new Date('2026-02-06T10:00:00Z'), // 5 days ago
    },
    {
      id: '5',
      workItemId: 'wi-5',
      workItemTitle: 'Earlier Event',
      planId: 'plan-3',
      planName: 'Plan C',
      oldStatus: WorkItemStatus.Blocked,
      newStatus: WorkItemStatus.Failed,
      timestamp: new Date('2026-01-01T10:00:00Z'), // 41 days ago
    },
  ];

  it('shows loading skeleton initially', () => {
    mockGetActivity.mockImplementation(
      () => new Promise(() => {}), // Never resolves
    );
    renderActivityFeed();

    // Check for skeleton elements
    const skeletons = screen
      .getAllByRole('generic')
      .filter((el) => el.className.includes('animate-pulse'));
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders empty state when no events', async () => {
    mockGetActivity.mockResolvedValue([]);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('No recent activity')).toBeInTheDocument();
    });

    expect(
      screen.getByText('Work item status changes will appear here.'),
    ).toBeInTheDocument();
    expect(screen.getByText('📊')).toBeInTheDocument();
  });

  it('renders activity feed with events', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    expect(screen.getByText('Today Event 1')).toBeInTheDocument();
    expect(screen.getByText('Yesterday Event')).toBeInTheDocument();
  });

  it('groups events by date', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Today')).toBeInTheDocument();
    });

    expect(screen.getByText('Yesterday')).toBeInTheDocument();
    expect(screen.getByText('This Week')).toBeInTheDocument();
    expect(screen.getByText('Earlier')).toBeInTheDocument();
  });

  it('displays events under correct date groups', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Today')).toBeInTheDocument();
    });

    // Today section should have 2 events
    const todaySection = screen.getByText('Today').parentElement;
    expect(todaySection).toBeInTheDocument();

    // Check events are present
    expect(screen.getByText('Today Event 1')).toBeInTheDocument();
    expect(screen.getByText('Today Event 2')).toBeInTheDocument();
  });

  it('shows only last 20 events', async () => {
    const manyEvents: ActivityEvent[] = Array.from({ length: 30 }, (_, i) => ({
      id: `event-${i}`,
      workItemId: `wi-${i}`,
      workItemTitle: `Event ${i}`,
      planId: 'plan-1',
      planName: 'Plan A',
      oldStatus: WorkItemStatus.Ready,
      newStatus: WorkItemStatus.InProgress,
      timestamp: new Date('2026-02-11T10:00:00Z'),
    }));

    mockGetActivity.mockResolvedValue(manyEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    // Should only render first 20
    expect(screen.getByText('Event 0')).toBeInTheDocument();
    expect(screen.getByText('Event 19')).toBeInTheDocument();
    expect(screen.queryByText('Event 20')).not.toBeInTheDocument();
  });

  it('renders refresh button', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByLabelText('Refresh activity')).toBeInTheDocument();
    });
  });

  it('refetches data when refresh button clicked', async () => {
    const user = userEvent.setup();
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    const refreshButton = screen.getByLabelText('Refresh activity');
    await user.click(refreshButton);

    // API should be called again
    await waitFor(() => {
      expect(mockGetActivity).toHaveBeenCalledTimes(2);
    });
  });

  it('has scrollable container with max height', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    const scrollContainer =
      screen.getByText('Recent Activity').parentElement?.nextElementSibling;
    expect(scrollContainer).toHaveClass('max-h-96', 'overflow-y-auto');
  });

  it('displays status transitions correctly', async () => {
    const firstEvent = mockEvents[0];
    if (!firstEvent) throw new Error('Expected first event');
    mockGetActivity.mockResolvedValue([firstEvent]);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Ready')).toBeInTheDocument();
    });

    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('displays plan names', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      const planAElements = screen.getAllByText('Plan A');
      expect(planAElements.length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText('Plan B').length).toBeGreaterThan(0);
    expect(screen.getByText('Plan C')).toBeInTheDocument();
  });

  it('does not show empty date groups', async () => {
    const todayOnlyEvents: ActivityEvent[] = [
      {
        id: '1',
        workItemId: 'wi-1',
        workItemTitle: 'Today Event',
        planId: 'plan-1',
        planName: 'Plan A',
        oldStatus: WorkItemStatus.Ready,
        newStatus: WorkItemStatus.InProgress,
        timestamp: new Date('2026-02-11T10:00:00Z'),
      },
    ];

    mockGetActivity.mockResolvedValue(todayOnlyEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Today')).toBeInTheDocument();
    });

    expect(screen.queryByText('Yesterday')).not.toBeInTheDocument();
    expect(screen.queryByText('This Week')).not.toBeInTheDocument();
    expect(screen.queryByText('Earlier')).not.toBeInTheDocument();
  });

  it('has accessible structure', async () => {
    mockGetActivity.mockResolvedValue(mockEvents);
    renderActivityFeed();

    await waitFor(() => {
      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
    });

    // Widget title should be h3
    const title = screen.getByText('Recent Activity');
    expect(title.tagName).toBe('H3');

    // Date group headers should be h4
    const todayHeader = screen.getByText('Today');
    expect(todayHeader.tagName).toBe('H4');
  });

  it('handles API error gracefully', async () => {
    mockGetActivity.mockRejectedValue(new Error('API Error'));
    renderActivityFeed();

    // Should show empty state on error (React Query default behavior)
    await waitFor(() => {
      expect(screen.getByText('No recent activity')).toBeInTheDocument();
    });
  });
});
