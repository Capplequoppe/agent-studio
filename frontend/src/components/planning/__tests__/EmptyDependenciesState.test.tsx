import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyDependenciesState } from '../EmptyDependenciesState';

describe('EmptyDependenciesState', () => {
  describe('When work items exist', () => {
    it('renders empty state with icon and message', () => {
      render(<EmptyDependenciesState onAddDependency={vi.fn()} hasWorkItems />);

      expect(
        screen.getByRole('heading', { name: 'No dependencies yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Dependencies help you track which work items/),
      ).toBeInTheDocument();
    });

    it('calls onAddDependency when add button is clicked', async () => {
      const user = userEvent.setup();
      const handleAddDependency = vi.fn();

      render(
        <EmptyDependenciesState
          onAddDependency={handleAddDependency}
          hasWorkItems
        />,
      );

      const button = screen.getByRole('button', { name: 'Add Dependency' });
      await user.click(button);

      expect(handleAddDependency).toHaveBeenCalledOnce();
    });
  });

  describe('When no work items exist', () => {
    it('renders empty state prompting to create work items', () => {
      render(
        <EmptyDependenciesState
          onAddDependency={vi.fn()}
          hasWorkItems={false}
          onCreateWorkItem={vi.fn()}
        />,
      );

      expect(
        screen.getByRole('heading', { name: 'No work items yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Create work items first before adding dependencies between them.',
        ),
      ).toBeInTheDocument();
    });

    it('calls onCreateWorkItem when create button is clicked', async () => {
      const user = userEvent.setup();
      const handleCreateWorkItem = vi.fn();

      render(
        <EmptyDependenciesState
          onAddDependency={vi.fn()}
          hasWorkItems={false}
          onCreateWorkItem={handleCreateWorkItem}
        />,
      );

      const button = screen.getByRole('button', { name: 'Create Work Item' });
      await user.click(button);

      expect(handleCreateWorkItem).toHaveBeenCalledOnce();
    });
  });
});
