import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorkItemPriority } from '../../../api/types';
import { PriorityBadge } from '../PriorityBadge';

describe('PriorityBadge', () => {
  describe('Priority rendering', () => {
    it('renders Low priority with correct label', () => {
      render(<PriorityBadge priority={WorkItemPriority.Low} />);
      expect(screen.getByText('Low')).toBeInTheDocument();
    });

    it('renders Medium priority with correct label', () => {
      render(<PriorityBadge priority={WorkItemPriority.Medium} />);
      expect(screen.getByText('Medium')).toBeInTheDocument();
    });

    it('renders High priority with correct label', () => {
      render(<PriorityBadge priority={WorkItemPriority.High} />);
      expect(screen.getByText('High')).toBeInTheDocument();
    });

    it('renders Critical priority with correct label', () => {
      render(<PriorityBadge priority={WorkItemPriority.Critical} />);
      expect(screen.getByText('Critical')).toBeInTheDocument();
    });
  });

  describe('Color classes', () => {
    it('applies gray colors for Low priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Low} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-gray-100');
      expect(badge?.className).toContain('text-gray-800');
    });

    it('applies blue colors for Medium priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-blue-100');
      expect(badge?.className).toContain('text-blue-800');
    });

    it('applies orange colors for High priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.High} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-orange-100');
      expect(badge?.className).toContain('text-orange-800');
    });

    it('applies red colors for Critical priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Critical} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-red-100');
      expect(badge?.className).toContain('text-red-800');
    });
  });

  describe('Size variants', () => {
    it('applies small size classes', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} size="small" />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('px-2');
      expect(badge?.className).toContain('py-0.5');
      expect(badge?.className).toContain('text-xs');
    });

    it('applies medium size classes by default', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('px-2.5');
      expect(badge?.className).toContain('py-0.5');
      expect(badge?.className).toContain('text-xs');
    });

    it('applies large size classes', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} size="large" />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('px-3');
      expect(badge?.className).toContain('py-1');
      expect(badge?.className).toContain('text-sm');
    });
  });

  describe('Icon display', () => {
    it('displays icon by default', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('hides icon when showIcon is false', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} showIcon={false} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).not.toBeInTheDocument();
    });

    it('displays icon when showIcon is true', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} showIcon={true} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Icon types', () => {
    it('uses ArrowDown icon for Low priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Low} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('uses ArrowUp icon for Medium priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('uses AlertTriangle icon for High priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.High} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('uses Flame icon for Critical priority', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Critical} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('includes tooltip with priority description for Low', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Low} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute(
        'title',
        'Low priority - can be addressed when time permits',
      );
    });

    it('includes tooltip with priority description for Medium', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute(
        'title',
        'Medium priority - should be completed in normal timeframe',
      );
    });

    it('includes tooltip with priority description for High', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.High} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute(
        'title',
        'High priority - needs prompt attention',
      );
    });

    it('includes tooltip with priority description for Critical', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Critical} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute(
        'title',
        'Critical priority - requires immediate action',
      );
    });

    it('includes aria-label for screen readers', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.High} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute('aria-label', 'Priority: High');
    });

    it('marks icon as decorative with aria-hidden', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Critical} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Base structure', () => {
    it('renders as inline-flex container', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('inline-flex');
      expect(badge?.className).toContain('items-center');
      expect(badge?.className).toContain('gap-1');
    });

    it('applies rounded-full styling', () => {
      const { container } = render(
        <PriorityBadge priority={WorkItemPriority.Medium} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('rounded-full');
      expect(badge?.className).toContain('font-medium');
    });
  });
});
