import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Plan } from '../../../api/types';
import { PlanStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { PlanCard } from '../PlanCard';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('PlanCard', () => {
  const basePlan: Plan = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    title: 'Test Plan',
    description: 'Test Description',
    status: PlanStatus.Active,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    updatedAt: new Date('2024-01-02T00:00:00Z'),
    version: 1,
    epicCount: 3,
    workItemCount: 10,
    completedWorkItemCount: 4,
  };

  describe('Rendering', () => {
    it('renders plan title', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      expect(screen.getByText('Test Plan')).toBeInTheDocument();
    });

    it('renders plan description', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      expect(screen.getByText('Test Description')).toBeInTheDocument();
    });

    it('renders epic count', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      expect(screen.getByText('3 epics')).toBeInTheDocument();
    });

    it('renders work item count', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      expect(screen.getByText('10 work items')).toBeInTheDocument();
    });

    it('shows created timestamp', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      // formatDistanceToNow will format as "X days ago" or similar
      expect(screen.getByText(/created/i)).toBeInTheDocument();
    });

    it('shows updated timestamp', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      // formatDistanceToNow will format as "X days ago" or similar
      expect(screen.getByText(/updated/i)).toBeInTheDocument();
    });
  });

  describe('Progress Bar', () => {
    it('displays progress bar with correct percentage', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      // 4 completed / 10 total = 40%
      expect(screen.getByText('40%')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '40');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
      expect(progressBar).toHaveAttribute('aria-label', '40% complete');
    });

    it('shows 0% when no work items', () => {
      const emptyPlan: Plan = {
        ...basePlan,
        workItemCount: 0,
        completedWorkItemCount: 0,
      };

      renderWithProviders(<PlanCard plan={emptyPlan} />);

      expect(screen.getByText('0%')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '0');
    });

    it('shows 100% when all work items complete', () => {
      const completedPlan: Plan = {
        ...basePlan,
        workItemCount: 10,
        completedWorkItemCount: 10,
      };

      renderWithProviders(<PlanCard plan={completedPlan} />);

      expect(screen.getByText('100%')).toBeInTheDocument();

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-valuenow', '100');
    });

    it('rounds progress percentage correctly', () => {
      const plan: Plan = {
        ...basePlan,
        workItemCount: 3,
        completedWorkItemCount: 1,
      };

      renderWithProviders(<PlanCard plan={plan} />);

      // 1/3 = 33.333... should round to 33%
      expect(screen.getByText('33%')).toBeInTheDocument();
    });

    it('handles undefined counts gracefully', () => {
      const { epicCount, workItemCount, completedWorkItemCount, ...restPlan } =
        basePlan;
      const plan: Plan = {
        ...restPlan,
      };

      renderWithProviders(<PlanCard plan={plan} />);

      expect(screen.getByText('0 epics')).toBeInTheDocument();
      expect(screen.getByText('0 work items')).toBeInTheDocument();
      expect(screen.getByText('0%')).toBeInTheDocument();
    });
  });

  describe('Status Badge', () => {
    it('shows "Draft" status when progress is 0%', () => {
      const draftPlan: Plan = {
        ...basePlan,
        workItemCount: 10,
        completedWorkItemCount: 0,
      };

      renderWithProviders(<PlanCard plan={draftPlan} />);

      expect(screen.getByText('Draft')).toBeInTheDocument();
      const statusBadge = screen.getByText('Draft');
      expect(statusBadge).toHaveClass('bg-gray-100', 'text-gray-700');
    });

    it('shows "Completed" status when progress is 100%', () => {
      const completedPlan: Plan = {
        ...basePlan,
        workItemCount: 10,
        completedWorkItemCount: 10,
      };

      renderWithProviders(<PlanCard plan={completedPlan} />);

      expect(screen.getByText('Completed')).toBeInTheDocument();
      const statusBadge = screen.getByText('Completed');
      expect(statusBadge).toHaveClass('bg-green-100', 'text-green-700');
    });

    it('shows "Active" status when progress is between 0% and 100%', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      expect(screen.getByText('Active')).toBeInTheDocument();
      const statusBadge = screen.getByText('Active');
      expect(statusBadge).toHaveClass('bg-blue-100', 'text-blue-700');
    });
  });

  describe('Navigation', () => {
    it('navigates to plan detail page on click', async () => {
      const user = userEvent.setup();
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      await user.click(card);

      expect(mockNavigate).toHaveBeenCalledWith(
        '/plans/550e8400-e29b-41d4-a716-446655440000',
      );
    });

    it('is keyboard accessible (Enter key)', async () => {
      const user = userEvent.setup();
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      card.focus();
      await user.keyboard('{Enter}');

      expect(mockNavigate).toHaveBeenCalledWith(
        '/plans/550e8400-e29b-41d4-a716-446655440000',
      );
    });

    it('is keyboard accessible (Space key)', async () => {
      const user = userEvent.setup();
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      card.focus();
      await user.keyboard(' ');

      expect(mockNavigate).toHaveBeenCalledWith(
        '/plans/550e8400-e29b-41d4-a716-446655440000',
      );
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA label', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      expect(card).toHaveAttribute('aria-label', 'Plan: Test Plan');
    });

    it('progress bar has ARIA attributes', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toHaveAttribute('aria-label', '40% complete');
      expect(progressBar).toHaveAttribute('aria-valuenow', '40');
      expect(progressBar).toHaveAttribute('aria-valuemin', '0');
      expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    });

    it('card is focusable', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      card.focus();
      expect(card).toHaveFocus();
    });

    it('card is a button element', () => {
      renderWithProviders(<PlanCard plan={basePlan} />);

      const card = screen.getByRole('button', { name: /plan: test plan/i });
      expect(card.tagName).toBe('BUTTON');
    });
  });

  describe('Text Truncation', () => {
    it('truncates long titles', () => {
      const longTitlePlan: Plan = {
        ...basePlan,
        title:
          'This is a very long plan title that should be truncated with ellipsis when it exceeds the maximum width allowed by the card component design',
      };

      renderWithProviders(<PlanCard plan={longTitlePlan} />);

      const title = screen.getByText(/This is a very long plan title/);
      expect(title).toHaveClass('truncate');
    });

    it('truncates long descriptions with line clamp', () => {
      const longDescPlan: Plan = {
        ...basePlan,
        description:
          'This is a very long description that should be clamped to two lines when it exceeds the maximum height. '.repeat(
            5,
          ),
      };

      renderWithProviders(<PlanCard plan={longDescPlan} />);

      const description = screen.getByText(/This is a very long description/);
      expect(description).toHaveClass('line-clamp-2');
    });
  });

  describe('Security', () => {
    it('sanitizes title to prevent XSS (React escapes by default)', () => {
      const maliciousPlan: Plan = {
        ...basePlan,
        title: '<script>alert("xss")</script>',
      };

      renderWithProviders(<PlanCard plan={maliciousPlan} />);

      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });

    it('sanitizes description to prevent XSS', () => {
      const maliciousPlan: Plan = {
        ...basePlan,
        description: '<img src=x onerror="alert(1)">',
      };

      renderWithProviders(<PlanCard plan={maliciousPlan} />);

      const descElement = screen.getByText('<img src=x onerror="alert(1)">');
      expect(descElement.tagName).not.toBe('IMG');
      expect(descElement.textContent).toBe('<img src=x onerror="alert(1)">');
    });
  });

  describe('Edge Cases', () => {
    it('handles plan with no description', () => {
      const { description, ...restPlan } = basePlan;
      const plan: Plan = {
        ...restPlan,
      };

      renderWithProviders(<PlanCard plan={plan} />);

      // Description element should exist but be empty
      const card = screen.getByRole('button', { name: /plan: test plan/i });
      expect(card).toBeInTheDocument();
    });

    it('handles very recent timestamps', () => {
      const recentPlan: Plan = {
        ...basePlan,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      renderWithProviders(<PlanCard plan={recentPlan} />);

      // Should show "less than a minute ago" or similar
      expect(screen.getByText(/created/i)).toBeInTheDocument();
      expect(screen.getByText(/updated/i)).toBeInTheDocument();
    });

    it('handles large work item counts', () => {
      const largePlan: Plan = {
        ...basePlan,
        epicCount: 999,
        workItemCount: 9999,
        completedWorkItemCount: 5000,
      };

      renderWithProviders(<PlanCard plan={largePlan} />);

      expect(screen.getByText('999 epics')).toBeInTheDocument();
      expect(screen.getByText('9999 work items')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
    });
  });
});
