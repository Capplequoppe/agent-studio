import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyWorkItemsState } from '../EmptyWorkItemsState';

describe('EmptyWorkItemsState', () => {
  describe('No work items (not filtered)', () => {
    it('renders empty state with icon and message', () => {
      render(<EmptyWorkItemsState onCreateWorkItem={vi.fn()} />);

      expect(
        screen.getByRole('heading', { name: 'No work items yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Work items are the individual tasks/),
      ).toBeInTheDocument();
    });

    it('calls onCreateWorkItem when create button is clicked', async () => {
      const user = userEvent.setup();
      const handleCreateWorkItem = vi.fn();

      render(<EmptyWorkItemsState onCreateWorkItem={handleCreateWorkItem} />);

      const button = screen.getByRole('button', {
        name: 'Create Your First Task',
      });
      await user.click(button);

      expect(handleCreateWorkItem).toHaveBeenCalledOnce();
    });
  });

  describe('Filtered results empty', () => {
    it('renders filtered empty state', () => {
      render(
        <EmptyWorkItemsState
          onCreateWorkItem={vi.fn()}
          isFiltered
          onClearFilters={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('heading', { name: 'No items match your filters' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Try adjusting your filters to see more work items.'),
      ).toBeInTheDocument();
    });

    it('displays filter summary when provided', () => {
      render(
        <EmptyWorkItemsState
          onCreateWorkItem={vi.fn()}
          isFiltered
          onClearFilters={vi.fn()}
          filterSummary="Status: Completed, Priority: High"
        />,
      );

      expect(screen.getByText('Active filters:')).toBeInTheDocument();
      expect(
        screen.getByText('Status: Completed, Priority: High'),
      ).toBeInTheDocument();
    });

    it('calls onClearFilters when clear filters button is clicked', async () => {
      const user = userEvent.setup();
      const handleClearFilters = vi.fn();

      render(
        <EmptyWorkItemsState
          onCreateWorkItem={vi.fn()}
          isFiltered
          onClearFilters={handleClearFilters}
        />,
      );

      const button = screen.getByRole('button', { name: 'Clear Filters' });
      await user.click(button);

      expect(handleClearFilters).toHaveBeenCalledOnce();
    });

    it('shows create work item as secondary action in filtered state', () => {
      render(
        <EmptyWorkItemsState
          onCreateWorkItem={vi.fn()}
          isFiltered
          onClearFilters={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('button', { name: 'Clear Filters' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Create Work Item' }),
      ).toBeInTheDocument();
    });
  });
});
