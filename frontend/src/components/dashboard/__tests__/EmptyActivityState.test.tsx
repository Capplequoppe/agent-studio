import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyActivityState } from '../EmptyActivityState';

describe('EmptyActivityState', () => {
  it('renders empty state message', () => {
    render(<EmptyActivityState />);
    expect(screen.getByText('No recent activity')).toBeInTheDocument();
  });

  it('renders description text', () => {
    render(<EmptyActivityState />);
    expect(
      screen.getByText('Work item status changes will appear here.'),
    ).toBeInTheDocument();
  });

  it('renders icon', () => {
    render(<EmptyActivityState />);
    expect(screen.getByText('📊')).toBeInTheDocument();
  });

  it('has proper styling classes', () => {
    const { container } = render(<EmptyActivityState />);
    const rootElement = container.firstChild;
    expect(rootElement).toHaveClass('bg-white', 'rounded-lg', 'border');
  });

  it('centers content', () => {
    const { container } = render(<EmptyActivityState />);
    const contentContainer = container.querySelector('.flex');
    expect(contentContainer).toHaveClass(
      'flex-col',
      'items-center',
      'justify-center',
    );
  });
});
