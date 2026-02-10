import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WorkItemStatus } from '../../../api/types';
import { StatusBadge } from '../StatusBadge';

describe('StatusBadge', () => {
  describe('Status rendering', () => {
    it('renders Draft status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Draft} />);
      expect(screen.getByText('Draft')).toBeInTheDocument();
    });

    it('renders Ready status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Ready} />);
      expect(screen.getByText('Ready')).toBeInTheDocument();
    });

    it('renders In Progress status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.InProgress} />);
      expect(screen.getByText('In Progress')).toBeInTheDocument();
    });

    it('renders Completed status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Completed} />);
      expect(screen.getByText('Completed')).toBeInTheDocument();
    });

    it('renders Failed status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Failed} />);
      expect(screen.getByText('Failed')).toBeInTheDocument();
    });

    it('renders Blocked status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Blocked} />);
      expect(screen.getByText('Blocked')).toBeInTheDocument();
    });

    it('renders Cancelled status with correct label', () => {
      render(<StatusBadge status={WorkItemStatus.Cancelled} />);
      expect(screen.getByText('Cancelled')).toBeInTheDocument();
    });
  });

  describe('Color classes', () => {
    it('applies gray colors for Draft status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Draft} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-gray-100');
      expect(badge?.className).toContain('text-gray-800');
    });

    it('applies blue colors for Ready status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-blue-100');
      expect(badge?.className).toContain('text-blue-800');
    });

    it('applies yellow colors for In Progress status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.InProgress} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-yellow-100');
      expect(badge?.className).toContain('text-yellow-800');
    });

    it('applies green colors for Completed status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Completed} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-green-100');
      expect(badge?.className).toContain('text-green-800');
    });

    it('applies red colors for Failed status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Failed} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-red-100');
      expect(badge?.className).toContain('text-red-800');
    });

    it('applies orange colors for Blocked status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Blocked} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-orange-100');
      expect(badge?.className).toContain('text-orange-800');
    });

    it('applies gray colors for Cancelled status', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Cancelled} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('bg-gray-100');
      expect(badge?.className).toContain('text-gray-800');
    });
  });

  describe('Size variants', () => {
    it('applies small size classes', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} size="small" />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('px-2');
      expect(badge?.className).toContain('py-0.5');
      expect(badge?.className).toContain('text-xs');
    });

    it('applies medium size classes by default', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('px-2.5');
      expect(badge?.className).toContain('py-0.5');
      expect(badge?.className).toContain('text-xs');
    });

    it('applies large size classes', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} size="large" />,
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
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('hides icon when showIcon is false', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} showIcon={false} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).not.toBeInTheDocument();
    });

    it('displays icon when showIcon is true', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} showIcon={true} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('includes tooltip with status description', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute(
        'title',
        'Work item is ready to be started',
      );
    });

    it('includes aria-label for screen readers', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Completed} />,
      );
      const badge = container.querySelector('span');
      expect(badge).toHaveAttribute('aria-label', 'Status: Completed');
    });

    it('marks icon as decorative with aria-hidden', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.InProgress} />,
      );
      const icon = container.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Base structure', () => {
    it('renders as inline-flex container', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('inline-flex');
      expect(badge?.className).toContain('items-center');
      expect(badge?.className).toContain('gap-1');
    });

    it('applies rounded-full styling', () => {
      const { container } = render(
        <StatusBadge status={WorkItemStatus.Ready} />,
      );
      const badge = container.querySelector('span');
      expect(badge?.className).toContain('rounded-full');
      expect(badge?.className).toContain('font-medium');
    });
  });
});
