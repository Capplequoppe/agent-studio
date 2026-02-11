import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UnblockedItemsSkeleton } from '../UnblockedItemsSkeleton';

describe('UnblockedItemsSkeleton', () => {
  describe('Rendering', () => {
    it('should render skeleton container', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const mainContainer = container.querySelector('.bg-white');
      expect(mainContainer).toBeInTheDocument();
    });

    it('should render header skeleton', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const headerSkeleton = container.querySelector('.h-6.bg-gray-200.w-48');
      expect(headerSkeleton).toBeInTheDocument();
    });

    it('should render refresh button skeleton', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const refreshSkeleton = container.querySelector('.h-5.w-5.bg-gray-200');
      expect(refreshSkeleton).toBeInTheDocument();
    });

    it('should render 5 list item skeletons', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const listSkeletons = container.querySelectorAll(
        '.space-y-2 > div.p-3.animate-pulse',
      );
      expect(listSkeletons).toHaveLength(5);
    });

    it('should render footer skeleton', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const footerSkeleton = container.querySelector('.mt-4.h-5.w-24');
      expect(footerSkeleton).toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('should have white background with border', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const mainContainer = container.querySelector('.bg-white');
      expect(mainContainer).toHaveClass('rounded-lg');
      expect(mainContainer).toHaveClass('border');
      expect(mainContainer).toHaveClass('border-gray-200');
    });

    it('should have animate-pulse on skeleton elements', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const skeletonElements = container.querySelectorAll('.animate-pulse');
      expect(skeletonElements.length).toBeGreaterThan(0);
    });

    it('should have gray background on skeleton elements', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const grayElements = container.querySelectorAll('.bg-gray-200');
      expect(grayElements.length).toBeGreaterThan(0);
    });
  });

  describe('Layout', () => {
    it('should match actual component structure', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      // Header section
      const headerSection = container.querySelector(
        '.flex.items-center.justify-between.mb-4',
      );
      expect(headerSection).toBeInTheDocument();

      // List section
      const listSection = container.querySelector('.space-y-2');
      expect(listSection).toBeInTheDocument();

      // Footer section
      const footerSection = container.querySelector('.mt-4');
      expect(footerSection).toBeInTheDocument();
    });

    it('should have proper padding', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const mainContainer = container.querySelector('.bg-white');
      expect(mainContainer).toHaveClass('p-4');
    });

    it('should have proper spacing between list items', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const listContainer = container.querySelector('.space-y-2');
      expect(listContainer).toBeInTheDocument();
    });
  });

  describe('List Item Skeleton', () => {
    it('should have title skeleton', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const titleSkeletons = container.querySelectorAll('.h-5.bg-gray-200');
      expect(titleSkeletons.length).toBeGreaterThan(0);
    });

    it('should have plan name skeleton', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const planNameSkeletons = container.querySelectorAll('.h-4.bg-gray-200');
      expect(planNameSkeletons.length).toBeGreaterThan(0);
    });

    it('should have badge skeletons', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const badgeSkeletons = container.querySelectorAll(
        '.h-6.bg-gray-200.rounded-full',
      );
      expect(badgeSkeletons.length).toBeGreaterThan(0);
    });

    it('should use flexbox layout for items', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const itemContainers = container.querySelectorAll(
        '.flex.items-start.justify-between',
      );
      expect(itemContainers.length).toBeGreaterThan(0);
    });
  });

  describe('Accessibility', () => {
    it('should not interfere with screen readers', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      // Skeleton elements should not have interactive roles
      const interactiveElements = container.querySelectorAll(
        '[role="button"], [role="link"]',
      );
      expect(interactiveElements).toHaveLength(0);
    });
  });

  describe('Responsive', () => {
    it('should have responsive width constraints', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const titleSkeleton = container.querySelector('.w-3\\/4');
      expect(titleSkeleton).toBeInTheDocument();

      const planNameSkeleton = container.querySelector('.w-1\\/3');
      expect(planNameSkeleton).toBeInTheDocument();
    });
  });

  describe('Animation', () => {
    it('should have pulse animation on all skeleton elements', () => {
      const { container } = render(<UnblockedItemsSkeleton />);

      const headerSkeleton = container.querySelector('.h-6.bg-gray-200.w-48');
      expect(headerSkeleton).toHaveClass('animate-pulse');

      const listSkeletons = container.querySelectorAll('.p-3.rounded-lg');
      for (const skeleton of listSkeletons) {
        expect(skeleton).toHaveClass('animate-pulse');
      }

      const footerSkeleton = container.querySelector('.mt-4.h-5.w-24');
      expect(footerSkeleton).toHaveClass('animate-pulse');
    });
  });
});
