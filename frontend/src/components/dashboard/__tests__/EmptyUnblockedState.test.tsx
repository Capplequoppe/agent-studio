import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyUnblockedState } from '../EmptyUnblockedState';

describe('EmptyUnblockedState', () => {
  describe('Rendering', () => {
    it('should display checkmark emoji', () => {
      render(<EmptyUnblockedState />);

      expect(screen.getByText('✅')).toBeInTheDocument();
    });

    it('should display main heading', () => {
      render(<EmptyUnblockedState />);

      expect(
        screen.getByText('All tasks are blocked or complete!'),
      ).toBeInTheDocument();
    });

    it('should display encouragement message', () => {
      render(<EmptyUnblockedState />);

      expect(
        screen.getByText('Great job staying on top of dependencies.'),
      ).toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('should have white background with border', () => {
      const { container } = render(<EmptyUnblockedState />);

      const mainContainer = container.querySelector('.bg-white');
      expect(mainContainer).toHaveClass('rounded-lg');
      expect(mainContainer).toHaveClass('border');
      expect(mainContainer).toHaveClass('border-gray-200');
    });

    it('should center content', () => {
      const { container } = render(<EmptyUnblockedState />);

      const contentContainer = container.querySelector(
        '.flex.flex-col.items-center',
      );
      expect(contentContainer).toHaveClass('justify-center');
      expect(contentContainer).toHaveClass('text-center');
    });

    it('should have proper padding', () => {
      const { container } = render(<EmptyUnblockedState />);

      const mainContainer = container.querySelector('.bg-white');
      expect(mainContainer).toHaveClass('p-8');
    });
  });

  describe('Typography', () => {
    it('should have large emoji', () => {
      render(<EmptyUnblockedState />);

      const emoji = screen.getByText('✅');
      expect(emoji).toHaveClass('text-5xl');
      expect(emoji).toHaveClass('mb-3');
    });

    it('should have semibold heading', () => {
      render(<EmptyUnblockedState />);

      const heading = screen.getByRole('heading', {
        name: /all tasks are blocked or complete/i,
      });
      expect(heading).toHaveClass('font-semibold');
      expect(heading).toHaveClass('text-lg');
    });

    it('should have gray encouragement text', () => {
      render(<EmptyUnblockedState />);

      const encouragementText = screen.getByText(
        'Great job staying on top of dependencies.',
      );
      expect(encouragementText).toHaveClass('text-sm');
      expect(encouragementText).toHaveClass('text-gray-600');
    });
  });

  describe('Accessibility', () => {
    it('should have aria-hidden on emoji', () => {
      const { container } = render(<EmptyUnblockedState />);

      const emoji = screen.getByText('✅');
      expect(emoji).toHaveAttribute('aria-hidden', 'true');
      expect(container).toBeInTheDocument();
    });

    it('should have semantic heading', () => {
      render(<EmptyUnblockedState />);

      const heading = screen.getByRole('heading', {
        name: /all tasks are blocked or complete/i,
      });
      expect(heading.tagName).toBe('H3');
    });
  });

  describe('Layout', () => {
    it('should use flexbox column layout', () => {
      const { container } = render(<EmptyUnblockedState />);

      const contentContainer = container.querySelector('.flex.flex-col');
      expect(contentContainer).toBeInTheDocument();
    });

    it('should have proper spacing between elements', () => {
      render(<EmptyUnblockedState />);

      const heading = screen.getByRole('heading', {
        name: /all tasks are blocked or complete/i,
      });
      expect(heading).toHaveClass('mb-1');
    });
  });
});
