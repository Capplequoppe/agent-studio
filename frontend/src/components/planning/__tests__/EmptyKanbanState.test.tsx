import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorkItemStatus } from '../../../api/types';
import { EmptyKanbanState } from '../EmptyKanbanState';

describe('EmptyKanbanState', () => {
  it('renders compact empty state', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Draft} />);

    expect(
      screen.getByRole('heading', { name: 'No items' }),
    ).toBeInTheDocument();
  });

  it('shows status-specific message for draft', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Draft} />);

    expect(
      screen.getByText('Items will appear here when they are in draft status.'),
    ).toBeInTheDocument();
  });

  it('shows status-specific message for ready', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Ready} />);

    expect(
      screen.getByText(
        'Items will appear here when they are ready to be worked on.',
      ),
    ).toBeInTheDocument();
  });

  it('shows status-specific message for in progress', () => {
    render(<EmptyKanbanState status={WorkItemStatus.InProgress} />);

    expect(
      screen.getByText('Items will appear here when work begins on them.'),
    ).toBeInTheDocument();
  });

  it('shows status-specific message for completed', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Completed} />);

    expect(
      screen.getByText('Items will appear here when they are finished.'),
    ).toBeInTheDocument();
  });

  it('shows status-specific message for blocked', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Blocked} />);

    expect(
      screen.getByText(
        'Items will appear here when dependencies are incomplete.',
      ),
    ).toBeInTheDocument();
  });

  it('shows epic-filtered message when epic title provided', () => {
    render(
      <EmptyKanbanState
        status={WorkItemStatus.Draft}
        epicTitle="Authentication Epic"
      />,
    );

    expect(
      screen.getByText('No items in Authentication Epic'),
    ).toBeInTheDocument();
  });

  it('does not have action buttons in compact mode', () => {
    render(<EmptyKanbanState status={WorkItemStatus.Draft} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
