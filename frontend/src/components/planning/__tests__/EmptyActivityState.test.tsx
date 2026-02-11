import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyActivityState } from '../EmptyActivityState';

describe('EmptyActivityState', () => {
  it('renders compact empty state', () => {
    render(<EmptyActivityState />);

    expect(
      screen.getByRole('heading', { name: 'No recent activity' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Work item status changes, completions, and updates will appear here.',
      ),
    ).toBeInTheDocument();
  });

  it('does not show button when onViewWorkItems not provided', () => {
    render(<EmptyActivityState />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows view work items button when onViewWorkItems provided', () => {
    render(<EmptyActivityState onViewWorkItems={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: 'View Work Items' }),
    ).toBeInTheDocument();
  });

  it('calls onViewWorkItems when button is clicked', async () => {
    const user = userEvent.setup();
    const handleViewWorkItems = vi.fn();

    render(<EmptyActivityState onViewWorkItems={handleViewWorkItems} />);

    const button = screen.getByRole('button', { name: 'View Work Items' });
    await user.click(button);

    expect(handleViewWorkItems).toHaveBeenCalledOnce();
  });
});
