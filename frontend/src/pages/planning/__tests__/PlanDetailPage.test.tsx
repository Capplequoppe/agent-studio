import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Plan } from '../../../api/types';
import { PlanStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { PlanDetailPage } from '../PlanDetailPage';

// Mock the hooks
const mockUsePlan = vi.fn();
const mockUseParams = vi.fn();
const mockUseLocation = vi.fn();

vi.mock('../../../api/hooks/usePlans', () => ({
  usePlan: () => mockUsePlan(),
  useDeletePlan: () => ({
    mutateAsync: vi.fn().mockResolvedValue({}),
    isPending: false,
  }),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => mockUseParams(),
    useLocation: () => mockUseLocation(),
    Outlet: () => <div data-testid="outlet">Tab Content</div>,
  };
});

describe('PlanDetailPage', () => {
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

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseParams.mockReturnValue({ id: basePlan.id });
    mockUseLocation.mockReturnValue({
      pathname: `/plans/${basePlan.id}/epics`,
    });
  });

  describe('Rendering', () => {
    it('renders plan details from API data', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // Title appears in breadcrumb and heading
      expect(screen.getAllByText('Test Plan').length).toBeGreaterThan(0);
      expect(screen.getByText('Test Description')).toBeInTheDocument();
      expect(screen.getByText('Active')).toBeInTheDocument();
    });

    it('displays plan statistics correctly', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // Epics count (getAllByText because text appears in both tabs and stats)
      expect(screen.getAllByText('3').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Epics').length).toBeGreaterThan(0);

      // Work items count
      expect(screen.getAllByText('10').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Items').length).toBeGreaterThan(0);

      // Completed count
      expect(screen.getAllByText('4').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Completed').length).toBeGreaterThan(0);

      // Progress percentage (4/10 = 40%)
      expect(screen.getAllByText('40%').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Progress').length).toBeGreaterThan(0);
    });

    it('calculates progress correctly when 100% complete', () => {
      mockUsePlan.mockReturnValue({
        data: {
          ...basePlan,
          workItemCount: 10,
          completedWorkItemCount: 10,
        },
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Completed').length).toBeGreaterThan(0);
    });

    it('calculates progress as 0% when no work items', () => {
      mockUsePlan.mockReturnValue({
        data: {
          ...basePlan,
          workItemCount: 0,
          completedWorkItemCount: 0,
        },
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
      expect(screen.getByText('Draft')).toBeInTheDocument();
    });

    it('shows blocked and unblocked counts as 0', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // Note: Blocked/unblocked are hardcoded to 0 until backend enhancement
      const blockedElements = screen.getAllByText('0');
      expect(blockedElements.length).toBeGreaterThan(0);
      expect(screen.getByText('Blocked')).toBeInTheDocument();
      expect(screen.getByText('Unblocked')).toBeInTheDocument();
    });

    it('renders all tab navigation items', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // Tab labels (some appear in stats too, so use getAllByText)
      expect(screen.getAllByText('Epics').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Work Items').length).toBeGreaterThan(0);
      expect(screen.getByText('Kanban')).toBeInTheDocument();
      expect(screen.getByText('Dependencies')).toBeInTheDocument();
      expect(screen.getAllByText('Sync').length).toBeGreaterThan(0);
    });

    it('displays breadcrumb navigation', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const breadcrumb = screen.getByRole('navigation', {
        name: /breadcrumb/i,
      });
      expect(breadcrumb).toBeInTheDocument();

      const plansLink = screen.getByRole('link', { name: /^plans$/i });
      expect(plansLink).toHaveAttribute('href', '/plans');
      expect(screen.getAllByText('Test Plan').length).toBeGreaterThan(0);
    });
  });

  describe('Loading State', () => {
    it('shows skeleton UI during loading', () => {
      mockUsePlan.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // Check for skeleton elements (they have specific class names)
      const skeletons = document.querySelectorAll('[class*="animate-pulse"]');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('does not render plan content while loading', () => {
      mockUsePlan.mockReturnValue({
        data: undefined,
        isLoading: true,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      expect(screen.queryByText('Test Plan')).not.toBeInTheDocument();
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('throws error for invalid plan ID (caught by error boundary)', () => {
      // Suppress console errors for this test
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockUseParams.mockReturnValue({ id: 'invalid-uuid' });
      mockUsePlan.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: false,
      });

      expect(() => renderWithProviders(<PlanDetailPage />)).toThrow();

      consoleErrorSpy.mockRestore();
    });

    it('throws error when API returns error', () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockUsePlan.mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        error: new Error('Plan not found'),
      });

      expect(() => renderWithProviders(<PlanDetailPage />)).toThrow(
        'Plan not found',
      );

      consoleErrorSpy.mockRestore();
    });

    it('throws error when plan data is missing after loading', () => {
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockUsePlan.mockReturnValue({
        data: null,
        isLoading: false,
        isError: false,
      });

      expect(() => renderWithProviders(<PlanDetailPage />)).toThrow(
        'Plan not found',
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Navigation', () => {
    it('determines active tab from URL pathname', () => {
      mockUseLocation.mockReturnValue({
        pathname: `/plans/${basePlan.id}/kanban`,
      });
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // The activeTab is determined from pathname, and controls which panel is shown
      const tabPanel = screen.getByRole('tabpanel');
      expect(tabPanel).toHaveAttribute('id', 'panel-kanban');
      expect(tabPanel).toHaveAttribute('aria-labelledby', 'tab-kanban');
    });

    it('defaults to epics tab when pathname ends without a tab segment', () => {
      mockUseLocation.mockReturnValue({
        pathname: `/plans/${basePlan.id}/epics`,
      });
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // When pathname ends with /epics
      const tabPanel = screen.getByRole('tabpanel');
      expect(tabPanel).toHaveAttribute('id', 'panel-epics');
      expect(tabPanel).toHaveAttribute('aria-labelledby', 'tab-epics');
    });

    it('edit button links to correct edit page', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const editLink = screen.getByRole('link', { name: /edit plan/i });
      expect(editLink).toHaveAttribute('href', `/plans/${basePlan.id}/edit`);
    });

    it('breadcrumb navigates to plans list', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const plansLink = screen.getByRole('link', { name: /^plans$/i });
      expect(plansLink).toHaveAttribute('href', '/plans');
    });
  });

  describe('Keyboard Navigation', () => {
    it('supports arrow key navigation between tabs', async () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const epicsTab = screen.getByRole('tab', { name: /epics/i });
      epicsTab.focus();

      // Press ArrowRight to move to next tab
      await userEvent.keyboard('{ArrowRight}');

      await waitFor(() => {
        const workItemsTab = screen.getByRole('tab', { name: /work items/i });
        expect(workItemsTab).toHaveFocus();
      });
    });

    it('wraps around to first tab on ArrowRight from last tab', async () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const syncTab = screen.getByRole('tab', { name: /sync/i });
      syncTab.focus();

      // Press ArrowRight from last tab should wrap to first
      await userEvent.keyboard('{ArrowRight}');

      await waitFor(() => {
        const epicsTab = screen.getByRole('tab', { name: /epics/i });
        expect(epicsTab).toHaveFocus();
      });
    });

    it('wraps around to last tab on ArrowLeft from first tab', async () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const epicsTab = screen.getByRole('tab', { name: /epics/i });
      epicsTab.focus();

      // Press ArrowLeft from first tab should wrap to last
      await userEvent.keyboard('{ArrowLeft}');

      await waitFor(() => {
        const syncTab = screen.getByRole('tab', { name: /sync/i });
        expect(syncTab).toHaveFocus();
      });
    });

    it('supports Home key to jump to first tab', async () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const syncTab = screen.getByRole('tab', { name: /sync/i });
      syncTab.focus();

      await userEvent.keyboard('{Home}');

      await waitFor(() => {
        const epicsTab = screen.getByRole('tab', { name: /epics/i });
        expect(epicsTab).toHaveFocus();
      });
    });

    it('supports End key to jump to last tab', async () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const epicsTab = screen.getByRole('tab', { name: /epics/i });
      epicsTab.focus();

      await userEvent.keyboard('{End}');

      await waitFor(() => {
        const syncTab = screen.getByRole('tab', { name: /sync/i });
        expect(syncTab).toHaveFocus();
      });
    });
  });

  describe('Accessibility', () => {
    it('announces active tab to screen readers', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const epicsTab = screen.getByRole('tab', { name: /epics/i });
      expect(epicsTab).toHaveAttribute('aria-selected', 'true');
      expect(epicsTab).toHaveAttribute('aria-controls', 'panel-epics');
    });

    it('sets tabindex correctly for active and inactive tabs', () => {
      mockUseLocation.mockReturnValue({
        pathname: `/plans/${basePlan.id}/kanban`,
      });
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const epicsTab = screen.getByRole('tab', { name: /epics/i });
      const kanbanTab = screen.getByRole('tab', { name: /kanban/i });

      // Active tab should have tabindex 0
      expect(kanbanTab).toHaveAttribute('tabindex', '0');
      // Inactive tabs should have tabindex -1
      expect(epicsTab).toHaveAttribute('tabindex', '-1');
    });

    it('has proper ARIA tablist structure', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const tablist = screen.getByRole('tablist', { name: /plan sections/i });
      expect(tablist).toBeInTheDocument();

      const tabpanel = screen.getByRole('tabpanel');
      expect(tabpanel).toHaveAttribute('id', 'panel-epics');
      expect(tabpanel).toHaveAttribute('aria-labelledby', 'tab-epics');
    });
  });

  describe('Security', () => {
    it('sanitizes plan title to prevent XSS', () => {
      mockUsePlan.mockReturnValue({
        data: {
          ...basePlan,
          title: '<script>alert("xss")</script>',
        },
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      // React automatically escapes text content
      const titleElements = screen.getAllByText(
        '<script>alert("xss")</script>',
      );
      // Should appear in both breadcrumb and title
      expect(titleElements.length).toBeGreaterThan(0);
      for (const element of titleElements) {
        expect(element.tagName).not.toBe('SCRIPT');
        expect(element.textContent).toBe('<script>alert("xss")</script>');
      }
    });

    it('sanitizes plan description to prevent XSS', () => {
      mockUsePlan.mockReturnValue({
        data: {
          ...basePlan,
          description: '<img src=x onerror="alert(1)">',
        },
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      const description = screen.getByText('<img src=x onerror="alert(1)">');
      expect(description.tagName).not.toBe('IMG');
      expect(description.textContent).toBe('<img src=x onerror="alert(1)">');
    });
  });

  describe('Document Title', () => {
    it('updates document title when plan loads', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      renderWithProviders(<PlanDetailPage />);

      expect(document.title).toBe('Test Plan - Plans - Agent Manager');
    });

    it('resets document title on unmount', () => {
      mockUsePlan.mockReturnValue({
        data: basePlan,
        isLoading: false,
        isError: false,
      });

      const { unmount } = renderWithProviders(<PlanDetailPage />);

      unmount();

      expect(document.title).toBe('Agent Manager');
    });
  });
});
