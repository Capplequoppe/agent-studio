import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkItemPriority } from '../../../api/types';
import type { UnblockedWorkItem } from '../../../utils/priority-sort';
import { UnblockedWorkItemCard } from '../UnblockedWorkItemCard';

describe('UnblockedWorkItemCard', () => {
  const mockItem: UnblockedWorkItem = {
    id: '1',
    title: 'Implement authentication API',
    planId: 'plan-1',
    planName: 'Planning Bounded Context',
    priority: WorkItemPriority.High,
    status: 'ready',
  };

  const mockOnClick = vi.fn();

  describe('Rendering', () => {
    it('should display work item title', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      expect(
        screen.getByText('Implement authentication API'),
      ).toBeInTheDocument();
    });

    it('should display plan name', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      expect(screen.getByText('Planning Bounded Context')).toBeInTheDocument();
    });

    it('should truncate long titles to 50 characters', () => {
      const longTitleItem: UnblockedWorkItem = {
        ...mockItem,
        title:
          'This is a very long work item title that exceeds fifty characters and should be truncated',
      };

      render(
        <UnblockedWorkItemCard item={longTitleItem} onClick={mockOnClick} />,
      );

      expect(
        screen.getByText(
          /this is a very long work item title that exceeds f\.\.\./i,
        ),
      ).toBeInTheDocument();
    });

    it('should show full title in tooltip', () => {
      const longTitleItem: UnblockedWorkItem = {
        ...mockItem,
        title:
          'This is a very long work item title that exceeds fifty characters',
      };

      render(
        <UnblockedWorkItemCard item={longTitleItem} onClick={mockOnClick} />,
      );

      const titleElement = screen.getByText(/this is a very long/i);
      expect(titleElement).toHaveAttribute(
        'title',
        'This is a very long work item title that exceeds fifty characters',
      );
    });

    it('should display priority badge', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      expect(screen.getByText('High')).toBeInTheDocument();
    });

    it('should display status badge', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      expect(screen.getByText('Ready')).toBeInTheDocument();
    });
  });

  describe('Priority Badge Colors', () => {
    it('should display critical priority badge with red color', () => {
      const criticalItem: UnblockedWorkItem = {
        ...mockItem,
        priority: WorkItemPriority.Critical,
      };

      render(
        <UnblockedWorkItemCard item={criticalItem} onClick={mockOnClick} />,
      );

      const badge = screen.getByText('Critical');
      expect(badge).toHaveClass('bg-red-100');
      expect(badge).toHaveClass('text-red-800');
    });

    it('should display high priority badge with orange color', () => {
      const highItem: UnblockedWorkItem = {
        ...mockItem,
        priority: WorkItemPriority.High,
      };

      render(<UnblockedWorkItemCard item={highItem} onClick={mockOnClick} />);

      const badge = screen.getByText('High');
      expect(badge).toHaveClass('bg-orange-100');
      expect(badge).toHaveClass('text-orange-800');
    });

    it('should display medium priority badge with blue color', () => {
      const mediumItem: UnblockedWorkItem = {
        ...mockItem,
        priority: WorkItemPriority.Medium,
      };

      render(<UnblockedWorkItemCard item={mediumItem} onClick={mockOnClick} />);

      const badge = screen.getByText('Medium');
      expect(badge).toHaveClass('bg-blue-100');
      expect(badge).toHaveClass('text-blue-800');
    });

    it('should display low priority badge with gray color', () => {
      const lowItem: UnblockedWorkItem = {
        ...mockItem,
        priority: WorkItemPriority.Low,
      };

      render(<UnblockedWorkItemCard item={lowItem} onClick={mockOnClick} />);

      const badge = screen.getByText('Low');
      expect(badge).toHaveClass('bg-gray-100');
      expect(badge).toHaveClass('text-gray-800');
    });
  });

  describe('Interactions', () => {
    it('should call onClick when card is clicked', async () => {
      const user = userEvent.setup();
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      await user.click(card);

      expect(mockOnClick).toHaveBeenCalledWith(mockItem);
    });

    it('should call onClick when Enter key is pressed', async () => {
      const user = userEvent.setup();
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      card.focus();
      await user.keyboard('{Enter}');

      expect(mockOnClick).toHaveBeenCalledWith(mockItem);
    });

    it('should call onClick when Space key is pressed', async () => {
      const user = userEvent.setup();
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      card.focus();
      await user.keyboard(' ');

      expect(mockOnClick).toHaveBeenCalledWith(mockItem);
    });

    it('should show hover effect on mouseover', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });

      expect(card).toHaveClass('hover:bg-gray-50');
      expect(card).toHaveClass('cursor-pointer');
    });
  });

  describe('Accessibility', () => {
    it('should have button role', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      expect(card).toBeInTheDocument();
    });

    it('should be keyboard focusable', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      // Button elements are inherently focusable
      expect(card.tagName).toBe('BUTTON');
    });

    it('should have descriptive aria-label', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      expect(card).toHaveAttribute(
        'aria-label',
        'Open work item: Implement authentication API',
      );
    });

    it('should have focus ring', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      expect(card).toHaveClass('focus:outline-none');
      expect(card).toHaveClass('focus:ring-2');
      expect(card).toHaveClass('focus:ring-blue-500');
    });
  });

  describe('Layout', () => {
    it('should use flexbox layout', () => {
      const { container } = render(
        <UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />,
      );

      const cardContent = container.querySelector('.flex.items-start');
      expect(cardContent).toBeInTheDocument();
    });

    it('should have proper spacing and padding', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const card = screen.getByRole('button', {
        name: /open work item: implement authentication api/i,
      });
      expect(card).toHaveClass('p-3');
      expect(card).toHaveClass('rounded-lg');
    });

    it('should truncate title text', () => {
      render(<UnblockedWorkItemCard item={mockItem} onClick={mockOnClick} />);

      const titleElement = screen.getByText('Implement authentication API');
      expect(titleElement).toHaveClass('truncate');
    });
  });
});
