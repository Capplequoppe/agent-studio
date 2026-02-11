import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { WorkItemStatus } from '../../../api/types';
import type { ActivityEvent } from '../../../api/types/activity';
import { ActivityEntry } from '../ActivityEntry';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock formatRelativeTime
vi.mock('../../../utils/formatters', () => ({
  formatRelativeTime: () => '2 hours ago',
}));

describe('ActivityEntry', () => {
  const mockEvent: ActivityEvent = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    workItemId: '223e4567-e89b-12d3-a456-426614174000',
    workItemTitle: 'Implement API client',
    planId: '323e4567-e89b-12d3-a456-426614174000',
    planName: 'Planning UI',
    oldStatus: WorkItemStatus.Ready,
    newStatus: WorkItemStatus.InProgress,
    timestamp: new Date('2026-02-11T10:00:00Z'),
  };

  const renderActivityEntry = (event: ActivityEvent) => {
    return render(
      <BrowserRouter>
        <ActivityEntry event={event} />
      </BrowserRouter>,
    );
  };

  it('renders work item title', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByText('Implement API client')).toBeInTheDocument();
  });

  it('renders plan name', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByText('Planning UI')).toBeInTheDocument();
  });

  it('renders relative timestamp', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByText('2 hours ago')).toBeInTheDocument();
  });

  it('renders old status badge', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('renders new status badge', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByText('In Progress')).toBeInTheDocument();
  });

  it('renders arrow between status badges', () => {
    renderActivityEntry(mockEvent);
    expect(screen.getByLabelText('changed to')).toHaveTextContent('→');
  });

  it('navigates to work item detail on click', async () => {
    const user = userEvent.setup();
    renderActivityEntry(mockEvent);

    const entry = screen.getByRole('button');
    await user.click(entry);

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/323e4567-e89b-12d3-a456-426614174000/work-items/223e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('navigates on Enter key', async () => {
    const user = userEvent.setup();
    renderActivityEntry(mockEvent);

    const entry = screen.getByRole('button');
    entry.focus();
    await user.keyboard('{Enter}');

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/323e4567-e89b-12d3-a456-426614174000/work-items/223e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('navigates on Space key', async () => {
    const user = userEvent.setup();
    renderActivityEntry(mockEvent);

    const entry = screen.getByRole('button');
    entry.focus();
    await user.keyboard(' ');

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/323e4567-e89b-12d3-a456-426614174000/work-items/223e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('has accessible role as button', () => {
    renderActivityEntry(mockEvent);
    const entry = screen.getByRole('button');
    // Button elements are focusable by default, no explicit tabIndex needed
    expect(entry).toBeInTheDocument();
    expect(entry.tagName).toBe('BUTTON');
  });

  it('displays title with tooltip', () => {
    renderActivityEntry(mockEvent);
    const title = screen.getByText('Implement API client');
    expect(title).toHaveAttribute('title', 'Implement API client');
  });

  it('handles long work item title with truncation', () => {
    const longTitleEvent: ActivityEvent = {
      ...mockEvent,
      workItemTitle:
        'This is a very long work item title that should be truncated when displayed',
    };
    renderActivityEntry(longTitleEvent);

    const title = screen.getByText(longTitleEvent.workItemTitle);
    expect(title).toHaveClass('truncate');
  });

  it('renders different status transitions correctly', () => {
    const completedEvent: ActivityEvent = {
      ...mockEvent,
      oldStatus: WorkItemStatus.InProgress,
      newStatus: WorkItemStatus.Completed,
    };
    renderActivityEntry(completedEvent);

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('renders blocked status transition', () => {
    const blockedEvent: ActivityEvent = {
      ...mockEvent,
      oldStatus: WorkItemStatus.InProgress,
      newStatus: WorkItemStatus.Blocked,
    };
    renderActivityEntry(blockedEvent);

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Blocked')).toBeInTheDocument();
  });

  it('renders failed status transition', () => {
    const failedEvent: ActivityEvent = {
      ...mockEvent,
      oldStatus: WorkItemStatus.InProgress,
      newStatus: WorkItemStatus.Failed,
    };
    renderActivityEntry(failedEvent);

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });
});
