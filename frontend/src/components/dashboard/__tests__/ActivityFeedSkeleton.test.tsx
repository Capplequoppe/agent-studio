import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ActivityFeedSkeleton } from '../ActivityFeedSkeleton';

describe('ActivityFeedSkeleton', () => {
  it('renders skeleton structure', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('has animate-pulse elements', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    const pulsingElements = container.querySelectorAll('.animate-pulse');
    expect(pulsingElements.length).toBeGreaterThan(0);
  });

  it('renders title skeleton', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    const titleSkeleton = container.querySelector('.h-6.bg-gray-200.w-40');
    expect(titleSkeleton).toBeInTheDocument();
  });

  it('renders date group skeletons', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    const dateGroupSkeletons = container.querySelectorAll(
      '.h-4.bg-gray-200.w-20',
    );
    expect(dateGroupSkeletons.length).toBe(3); // 3 date groups
  });

  it('renders entry skeletons', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    const entrySkeletons = container.querySelectorAll(
      '.h-5.bg-gray-200.w-3\\/4',
    );
    expect(entrySkeletons.length).toBe(6); // 3 groups × 2 entries
  });

  it('has proper container styling', () => {
    const { container } = render(<ActivityFeedSkeleton />);
    const rootElement = container.firstChild;
    expect(rootElement).toHaveClass('bg-white', 'rounded-lg', 'border');
  });

  it('matches activity feed structure', () => {
    const { container } = render(<ActivityFeedSkeleton />);

    // Should have space-y-4 for groups
    const groupsContainer = container.querySelector('.space-y-4');
    expect(groupsContainer).toBeInTheDocument();

    // Each group should have space-y-2 for entries
    const entryContainers = container.querySelectorAll('.space-y-2');
    expect(entryContainers.length).toBe(3); // 3 date groups
  });
});
