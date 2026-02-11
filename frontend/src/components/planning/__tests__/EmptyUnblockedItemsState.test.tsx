import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyUnblockedItemsState } from '../EmptyUnblockedItemsState';

describe('EmptyUnblockedItemsState', () => {
  describe('When no work items exist', () => {
    it('renders empty state for no work items', () => {
      render(<EmptyUnblockedItemsState hasWorkItems={false} />);

      expect(
        screen.getByRole('heading', { name: 'No work items yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Create work items to see unblocked tasks here.'),
      ).toBeInTheDocument();
    });

    it('shows view all items button when onViewAllItems provided', () => {
      render(
        <EmptyUnblockedItemsState
          hasWorkItems={false}
          onViewAllItems={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('button', { name: 'View All Items' }),
      ).toBeInTheDocument();
    });
  });

  describe('When all items are blocked or complete', () => {
    it('renders encouraging empty state', () => {
      render(<EmptyUnblockedItemsState hasWorkItems />);

      expect(
        screen.getByRole('heading', { name: 'All tasks handled!' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          /Great job! All work items are either blocked or complete./,
        ),
      ).toBeInTheDocument();
    });

    it('calls onViewAllItems when button is clicked', async () => {
      const user = userEvent.setup();
      const handleViewAllItems = vi.fn();

      render(
        <EmptyUnblockedItemsState
          hasWorkItems
          onViewAllItems={handleViewAllItems}
        />,
      );

      const button = screen.getByRole('button', { name: 'View All Items' });
      await user.click(button);

      expect(handleViewAllItems).toHaveBeenCalledOnce();
    });
  });

  describe('Compact mode', () => {
    it('renders in compact mode', () => {
      render(<EmptyUnblockedItemsState hasWorkItems />);

      // Compact mode uses smaller text
      const heading = screen.getByRole('heading', {
        name: 'All tasks handled!',
      });
      expect(heading).toHaveClass('text-sm');
    });
  });
});
