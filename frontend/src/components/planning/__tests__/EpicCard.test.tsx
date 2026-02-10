import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Epic } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { EpicCard } from '../EpicCard';

describe('EpicCard', () => {
  const baseEpic: Epic = {
    id: 'epic-1',
    planId: 'plan-1',
    title: 'Test Epic',
    description: 'This is a test epic description',
    order: 1,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-02T00:00:00Z'),
  };

  const defaultProps = {
    epic: baseEpic,
    workItemCount: 10,
    completedWorkItemCount: 4,
    progress: 40,
  };

  describe('Rendering', () => {
    it('renders epic title', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(screen.getByText('Test Epic')).toBeInTheDocument();
    });

    it('renders epic description', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(
        screen.getByText('This is a test epic description'),
      ).toBeInTheDocument();
    });

    it('shows order number', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(screen.getByText('#1')).toBeInTheDocument();
    });

    it('displays work item counts', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(screen.getByText('4/10 tasks')).toBeInTheDocument();
    });

    it('shows progress bar with percentage', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(screen.getByText('40%')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '40');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
      expect(progressBar).toHaveAttribute('aria-label', '40% complete');
    });

    it('shows nested epic indicator when parentEpicId exists', () => {
      const nestedEpic: Epic = {
        ...baseEpic,
        parentEpicId: 'parent-epic-1',
      };

      renderWithProviders(<EpicCard {...defaultProps} epic={nestedEpic} />);

      expect(screen.getByText('Nested Epic')).toBeInTheDocument();
    });

    it('does not show nested epic indicator when no parentEpicId', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      expect(screen.queryByText('Nested Epic')).not.toBeInTheDocument();
    });

    it('does not render description when not provided', () => {
      const { description, ...epicWithoutDesc } = baseEpic;
      const epic: Epic = {
        ...epicWithoutDesc,
      };

      renderWithProviders(<EpicCard {...defaultProps} epic={epic} />);

      expect(
        screen.queryByText('This is a test epic description'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Text Truncation', () => {
    it('truncates long descriptions with line clamp', () => {
      const longDescEpic: Epic = {
        ...baseEpic,
        description:
          'This is a very long description that should be clamped to two lines when it exceeds the maximum height. '.repeat(
            5,
          ),
      };

      renderWithProviders(<EpicCard {...defaultProps} epic={longDescEpic} />);

      const description = screen.getByText(/This is a very long description/);
      expect(description).toHaveClass('line-clamp-2');
    });
  });

  describe('Action Menu', () => {
    it('toggles action menu on button click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<EpicCard {...defaultProps} />);

      const menuButton = screen.getByRole('button', { name: /epic actions/i });
      expect(menuButton).toHaveAttribute('aria-haspopup', 'true');
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');

      // Menu should not be visible initially
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();

      // Click to open menu
      await user.click(menuButton);
      expect(menuButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Edit')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();

      // Click to close menu
      await user.click(menuButton);
      expect(menuButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
    });

    it('calls onEdit when Edit button clicked', async () => {
      const user = userEvent.setup();
      const onEdit = vi.fn();
      renderWithProviders(<EpicCard {...defaultProps} onEdit={onEdit} />);

      // Open menu
      const menuButton = screen.getByRole('button', { name: /epic actions/i });
      await user.click(menuButton);

      // Click Edit
      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      expect(onEdit).toHaveBeenCalledOnce();
    });

    it('calls onDelete when Delete button clicked', async () => {
      const user = userEvent.setup();
      const onDelete = vi.fn();
      renderWithProviders(<EpicCard {...defaultProps} onDelete={onDelete} />);

      // Open menu
      const menuButton = screen.getByRole('button', { name: /epic actions/i });
      await user.click(menuButton);

      // Click Delete
      const deleteButton = screen.getByText('Delete');
      await user.click(deleteButton);

      expect(onDelete).toHaveBeenCalledOnce();
    });

    it('closes menu after Edit clicked', async () => {
      const user = userEvent.setup();
      const onEdit = vi.fn();
      renderWithProviders(<EpicCard {...defaultProps} onEdit={onEdit} />);

      // Open menu
      const menuButton = screen.getByRole('button', { name: /epic actions/i });
      await user.click(menuButton);
      expect(screen.getByText('Edit')).toBeInTheDocument();

      // Click Edit
      const editButton = screen.getByText('Edit');
      await user.click(editButton);

      // Menu should close
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
    });
  });

  describe('Security', () => {
    it('sanitizes title to prevent XSS (React escapes by default)', () => {
      const maliciousEpic: Epic = {
        ...baseEpic,
        title: '<script>alert("xss")</script>',
      };

      renderWithProviders(<EpicCard {...defaultProps} epic={maliciousEpic} />);

      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });

    it('sanitizes description to prevent XSS', () => {
      const maliciousEpic: Epic = {
        ...baseEpic,
        description: '<img src=x onerror="alert(1)">',
      };

      renderWithProviders(<EpicCard {...defaultProps} epic={maliciousEpic} />);

      const descElement = screen.getByText('<img src=x onerror="alert(1)">');
      expect(descElement.tagName).not.toBe('IMG');
      expect(descElement.textContent).toBe('<img src=x onerror="alert(1)">');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA label', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      const card = screen.getByRole('button', {
        name: /epic: test epic, order 1, 40% complete/i,
      });
      expect(card).toHaveAttribute(
        'aria-label',
        'Epic: Test Epic, order 1, 40% complete',
      );
    });

    it('progress bar has ARIA attributes', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', '40% complete');
      expect(progressBar).toHaveAttribute('aria-valuenow', '40');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    });

    it('card is keyboard navigable (Tab)', () => {
      renderWithProviders(<EpicCard {...defaultProps} />);

      const card = screen.getByRole('button', {
        name: /epic: test epic, order 1, 40% complete/i,
      });
      // Button elements are focusable by default (no need for explicit tabIndex)
      card.focus();
      expect(card).toHaveFocus();
    });

    it('card responds to Enter key', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      renderWithProviders(<EpicCard {...defaultProps} onClick={onClick} />);

      const card = screen.getByRole('button', {
        name: /epic: test epic, order 1, 40% complete/i,
      });
      card.focus();
      await user.keyboard('{Enter}');

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('Edge Cases', () => {
    it('handles 0% progress', () => {
      renderWithProviders(
        <EpicCard
          {...defaultProps}
          workItemCount={10}
          completedWorkItemCount={0}
          progress={0}
        />,
      );

      expect(screen.getByText('0%')).toBeInTheDocument();
      expect(screen.getByText('0/10 tasks')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '0');
    });

    it('handles 100% progress', () => {
      renderWithProviders(
        <EpicCard
          {...defaultProps}
          workItemCount={10}
          completedWorkItemCount={10}
          progress={100}
        />,
      );

      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('10/10 tasks')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '100');
    });

    it('handles epic with no work items', () => {
      renderWithProviders(
        <EpicCard
          {...defaultProps}
          workItemCount={0}
          completedWorkItemCount={0}
          progress={0}
        />,
      );

      expect(screen.getByText('0/0 tasks')).toBeInTheDocument();
      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });
});
