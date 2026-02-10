import { describe, expect, it } from 'vitest';
import { render, screen } from '../test/utils';
import { SessionStatusBadge } from './SessionStatusBadge';

describe('SessionStatusBadge', () => {
  it('renders pending status with gray badge', () => {
    render(<SessionStatusBadge status="pending" />);

    const badge = screen.getByText('Pending');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-surface-100');
  });

  it('renders running status with blue badge', () => {
    render(<SessionStatusBadge status="running" />);

    const badge = screen.getByText('Running');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-blue-50');
  });

  it('renders stopped status with amber badge', () => {
    render(<SessionStatusBadge status="stopped" />);

    const badge = screen.getByText('Stopped');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-amber-50');
  });

  it('renders error status with red badge', () => {
    render(<SessionStatusBadge status="error" />);

    const badge = screen.getByText('Error');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-red-50');
  });

  it('animates spinner for running status', () => {
    const { container } = render(<SessionStatusBadge status="running" />);

    // Find the SVG icon element
    const icon = container.querySelector('svg');
    expect(icon).toHaveClass('animate-spin');
  });
});
