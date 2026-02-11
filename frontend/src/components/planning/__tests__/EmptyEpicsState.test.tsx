import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyEpicsState } from '../EmptyEpicsState';

describe('EmptyEpicsState', () => {
  describe('No epics (not filtered)', () => {
    it('renders empty state with icon and message', () => {
      render(<EmptyEpicsState onCreateEpic={vi.fn()} />);

      expect(
        screen.getByRole('heading', { name: 'No epics yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Epics help you organize related work items/),
      ).toBeInTheDocument();
    });

    it('calls onCreateEpic when create button is clicked', async () => {
      const user = userEvent.setup();
      const handleCreateEpic = vi.fn();

      render(<EmptyEpicsState onCreateEpic={handleCreateEpic} />);

      const button = screen.getByRole('button', { name: 'Create Epic' });
      await user.click(button);

      expect(handleCreateEpic).toHaveBeenCalledOnce();
    });
  });

  describe('Filtered results empty', () => {
    it('renders filtered empty state with filter name', () => {
      render(
        <EmptyEpicsState
          onCreateEpic={vi.fn()}
          isFiltered
          filterName="draft"
          onClearFilters={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('heading', { name: 'No draft epics found' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Try changing the filter to see more epics.'),
      ).toBeInTheDocument();
    });

    it('calls onClearFilters when clear filters button is clicked', async () => {
      const user = userEvent.setup();
      const handleClearFilters = vi.fn();

      render(
        <EmptyEpicsState
          onCreateEpic={vi.fn()}
          isFiltered
          filterName="active"
          onClearFilters={handleClearFilters}
        />,
      );

      const button = screen.getByRole('button', { name: 'Clear Filters' });
      await user.click(button);

      expect(handleClearFilters).toHaveBeenCalledOnce();
    });

    it('shows create epic as secondary action in filtered state', () => {
      render(
        <EmptyEpicsState
          onCreateEpic={vi.fn()}
          isFiltered
          filterName="completed"
          onClearFilters={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('button', { name: 'Clear Filters' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Create Epic' }),
      ).toBeInTheDocument();
    });

    it('calls onCreateEpic from secondary button in filtered state', async () => {
      const user = userEvent.setup();
      const handleCreateEpic = vi.fn();

      render(
        <EmptyEpicsState
          onCreateEpic={handleCreateEpic}
          isFiltered
          filterName="completed"
          onClearFilters={vi.fn()}
        />,
      );

      const button = screen.getByRole('button', { name: 'Create Epic' });
      await user.click(button);

      expect(handleCreateEpic).toHaveBeenCalledOnce();
    });
  });
});
