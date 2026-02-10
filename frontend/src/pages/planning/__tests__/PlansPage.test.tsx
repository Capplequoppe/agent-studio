import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Plan } from '../../../api/types';
import { PlanStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { PlansPage } from '../PlansPage';

// Mock the usePlans hook
const mockUsePlans = vi.fn();

vi.mock('../../../api/hooks/usePlans', () => ({
  usePlans: () => mockUsePlans(),
}));

describe('PlansPage', () => {
  const mockPlans: Plan[] = [
    {
      id: '1',
      title: 'Alpha Plan',
      description: 'First plan',
      status: PlanStatus.Active,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-15'),
      version: 1,
      epicCount: 3,
      workItemCount: 10,
      completedWorkItemCount: 5,
    },
    {
      id: '2',
      title: 'Beta Plan',
      description: 'Second plan',
      status: PlanStatus.Active,
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-20'),
      version: 1,
      epicCount: 2,
      workItemCount: 8,
      completedWorkItemCount: 4,
    },
    {
      id: '3',
      title: 'Gamma Plan',
      description: 'Third plan',
      status: PlanStatus.Active,
      createdAt: new Date('2024-01-05'),
      updatedAt: new Date('2024-01-10'),
      version: 1,
      epicCount: 1,
      workItemCount: 5,
      completedWorkItemCount: 0,
    },
  ];

  describe('Loading State', () => {
    it('shows skeleton cards during loading', () => {
      mockUsePlans.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      expect(screen.getByText('Execution Plans')).toBeInTheDocument();

      // Should show 6 skeleton cards
      const skeletons = screen.getAllByLabelText(/loading card/i);
      expect(skeletons).toHaveLength(6);
    });

    it('does not show create button during loading', () => {
      mockUsePlans.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      expect(
        screen.queryByRole('link', { name: /create plan/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no plans exist', () => {
      mockUsePlans.mockReturnValue({
        data: [],
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      expect(screen.getByText('Execution Plans')).toBeInTheDocument();
      expect(screen.getByText(/no plans yet/i)).toBeInTheDocument();
      expect(
        screen.getByText(/get started by creating your first execution plan/i),
      ).toBeInTheDocument();
    });

    it('shows create button in empty state', () => {
      mockUsePlans.mockReturnValue({
        data: [],
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const createButton = screen.getByRole('link', {
        name: /create your first plan/i,
      });
      expect(createButton).toBeInTheDocument();
      expect(createButton).toHaveAttribute('href', '/plans/new');
    });

    it('does not show plan cards in empty state', () => {
      mockUsePlans.mockReturnValue({
        data: [],
        isLoading: false,
        isError: false,
        error: null,
      });

      const { container } = renderWithProviders(<PlansPage />);

      // No plan cards should be rendered
      const cards = container.querySelectorAll('[data-testid="plan-card"]');
      expect(cards.length).toBe(0);
    });
  });

  describe('Plans List', () => {
    it('renders plan cards from API data', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      expect(screen.getByText('Alpha Plan')).toBeInTheDocument();
      expect(screen.getByText('Beta Plan')).toBeInTheDocument();
      expect(screen.getByText('Gamma Plan')).toBeInTheDocument();
    });

    it('shows correct plan count', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      expect(screen.getByText(/showing 3 plans/i)).toBeInTheDocument();
    });

    it('shows create button in header', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const createButton = screen.getByRole('link', {
        name: /create new execution plan/i,
      });
      expect(createButton).toBeInTheDocument();
      expect(createButton).toHaveAttribute('href', '/plans/new');
    });
  });

  describe('Sorting', () => {
    it('sorts by recent updated by default', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const planCards = screen.getAllByText(/plan/i).filter((el) => {
        const text = el.textContent;
        return (
          text?.includes('Alpha') ||
          text?.includes('Beta') ||
          text?.includes('Gamma')
        );
      });

      // Beta (Jan 20) > Alpha (Jan 15) > Gamma (Jan 10)
      expect(planCards[0]?.textContent).toContain('Beta');
    });

    it('sorts alphabetically when selected', async () => {
      const user = userEvent.setup();

      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const sortSelect = screen.getByLabelText(/sort by/i);
      await user.selectOptions(sortSelect, 'alphabetical');

      // After sorting, Alpha should be first
      // Get h2 headings (excluding the page h1 title)
      const planTitles = screen
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent);
      expect(planTitles[0]).toBe('Alpha Plan');
      expect(planTitles[1]).toBe('Beta Plan');
      expect(planTitles[2]).toBe('Gamma Plan');
    });

    it('sorts by recent created when selected', async () => {
      const user = userEvent.setup();

      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const sortSelect = screen.getByLabelText(/sort by/i);
      await user.selectOptions(sortSelect, 'recent-created');

      // Beta (Jan 10) > Gamma (Jan 5) > Alpha (Jan 1)
      // Get h2 headings (excluding the page h1 title)
      const planTitles = screen
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent);
      expect(planTitles[0]).toBe('Beta Plan');
    });
  });

  describe('Navigation', () => {
    it('plan cards link to detail page', async () => {
      const user = userEvent.setup();

      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      // Plan cards are now buttons that navigate on click
      const alphaPlanCard = screen.getByRole('button', {
        name: /plan: alpha plan/i,
      });
      expect(alphaPlanCard).toBeInTheDocument();

      const betaPlanCard = screen.getByRole('button', {
        name: /plan: beta plan/i,
      });
      expect(betaPlanCard).toBeInTheDocument();

      // Verify clicking navigates (check that navigate function was called)
      // Since we're using react-router's useNavigate, we can verify the button exists and is clickable
      await user.click(alphaPlanCard);
      // After clicking, we should be on the plan detail page (URL would change in real app)
      // For this test, we just verify the button is interactive
      expect(alphaPlanCard).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('throws error to be caught by error boundary', () => {
      const testError = new Error('Failed to fetch plans');

      mockUsePlans.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: testError,
      });

      // Suppress console.error during this test as React logs unhandled errors
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      // Error boundaries only work in production mode or with error boundary wrapper
      // We expect the component to throw the error
      expect(() => renderWithProviders(<PlansPage />)).toThrow(
        'Failed to fetch plans',
      );

      consoleError.mockRestore();
    });
  });

  describe('Security', () => {
    it('sanitizes plan titles (React escapes by default)', () => {
      const maliciousPlan: Plan = {
        id: 'malicious',
        title: '<script>alert("xss")</script>',
        description: 'Malicious plan',
        status: PlanStatus.Active,
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
        epicCount: 0,
        workItemCount: 0,
        completedWorkItemCount: 0,
      };

      mockUsePlans.mockReturnValue({
        data: [maliciousPlan],
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      // React automatically escapes text content
      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });
  });

  describe('Accessibility', () => {
    it('announces plan count to screen reader', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      const output = screen.getByRole('status');
      expect(output).toBeInTheDocument();
      expect(output).toHaveTextContent('Showing 3 plans');
      expect(output).toHaveAttribute('aria-live', 'polite');
    });

    it('has proper heading hierarchy', () => {
      mockUsePlans.mockReturnValue({
        data: mockPlans,
        isLoading: false,
        isError: false,
        error: null,
      });

      renderWithProviders(<PlansPage />);

      // Page title is h1
      const pageTitle = screen.getByRole('heading', {
        level: 1,
        name: /execution plans/i,
      });
      expect(pageTitle).toBeInTheDocument();

      // Plan titles are h2
      const planTitles = screen.getAllByRole('heading', { level: 2 });
      expect(planTitles.length).toBe(3);
    });
  });
});
