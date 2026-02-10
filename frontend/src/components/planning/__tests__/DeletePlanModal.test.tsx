import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Plan } from '../../../api/types';
import { PlanStatus } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { DeletePlanModal } from '../DeletePlanModal';

// Mock the hooks
const mockMutateAsync = vi.fn();
const mockNavigate = vi.fn();

vi.mock('../../../api/hooks/usePlans', () => ({
  useDeletePlan: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('DeletePlanModal', () => {
  const basePlan: Plan = {
    id: '123',
    title: 'Test Plan',
    description: 'Test Description',
    status: PlanStatus.Active,
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1,
    epicCount: 0,
    workItemCount: 0,
    completedWorkItemCount: 0,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockMutateAsync.mockResolvedValue({});
  });

  describe('Rendering', () => {
    it('renders modal with plan title when open', () => {
      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={vi.fn()} />,
      );

      expect(screen.getByText(/delete plan/i)).toBeInTheDocument();
      expect(screen.getByText('Test Plan')).toBeInTheDocument();
      expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
      expect(
        screen.getByText(/this action cannot be undone/i),
      ).toBeInTheDocument();
    });

    it('does not render when closed', () => {
      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen={false} onClose={vi.fn()} />,
      );

      expect(screen.queryByText(/delete plan/i)).not.toBeInTheDocument();
    });

    it('returns null when plan is null', () => {
      const { container } = renderWithProviders(
        <DeletePlanModal plan={null} isOpen onClose={vi.fn()} />,
      );

      expect(container.firstChild).toBeNull();
    });

    it('shows warning when plan has epics', () => {
      const planWithData: Plan = {
        ...basePlan,
        epicCount: 3,
        workItemCount: 0,
      };

      renderWithProviders(
        <DeletePlanModal plan={planWithData} isOpen onClose={vi.fn()} />,
      );

      expect(
        screen.getByText(/this plan contains 3 epics and 0 work items/i),
      ).toBeInTheDocument();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('shows warning when plan has work items', () => {
      const planWithData: Plan = {
        ...basePlan,
        epicCount: 2,
        workItemCount: 5,
      };

      renderWithProviders(
        <DeletePlanModal plan={planWithData} isOpen onClose={vi.fn()} />,
      );

      expect(
        screen.getByText(/this plan contains 2 epics and 5 work items/i),
      ).toBeInTheDocument();
    });

    it('uses singular form for 1 epic and 1 work item', () => {
      const planWithData: Plan = {
        ...basePlan,
        epicCount: 1,
        workItemCount: 1,
      };

      renderWithProviders(
        <DeletePlanModal plan={planWithData} isOpen onClose={vi.fn()} />,
      );

      expect(
        screen.getByText(/this plan contains 1 epic and 1 work item/i),
      ).toBeInTheDocument();
    });

    it('does not show warning when plan has no data', () => {
      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={vi.fn()} />,
      );

      expect(screen.queryByText(/this plan contains/i)).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('closes modal on cancel button click', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={onClose} />,
      );

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(onClose).toHaveBeenCalled();
    });

    it('deletes plan on delete button click', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={onClose} />,
      );

      const deleteButton = screen.getByRole('button', {
        name: /confirm deletion/i,
      });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith('123');
      });
    });

    it('closes modal and navigates after successful deletion', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={onClose} />,
      );

      const deleteButton = screen.getByRole('button', {
        name: /confirm deletion/i,
      });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
        expect(mockNavigate).toHaveBeenCalledWith('/plans');
      });
    });

    it('keeps modal open on deletion error', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      mockMutateAsync.mockRejectedValue(new Error('Network error'));

      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={onClose} />,
      );

      const deleteButton = screen.getByRole('button', {
        name: /confirm deletion/i,
      });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalled();
      });

      // Modal should stay open for retry
      expect(onClose).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels', () => {
      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={vi.fn()} />,
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/delete plan/i)).toBeInTheDocument();
    });

    it('has cancel and delete buttons with aria-labels', () => {
      renderWithProviders(
        <DeletePlanModal plan={basePlan} isOpen onClose={vi.fn()} />,
      );

      expect(
        screen.getByRole('button', { name: /cancel deletion/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /confirm deletion/i }),
      ).toBeInTheDocument();
    });

    it('warning has role="alert" for screen readers', () => {
      const planWithData: Plan = {
        ...basePlan,
        epicCount: 1,
        workItemCount: 1,
      };

      renderWithProviders(
        <DeletePlanModal plan={planWithData} isOpen onClose={vi.fn()} />,
      );

      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('Security', () => {
    it('sanitizes plan title (React escapes by default)', () => {
      const maliciousPlan: Plan = {
        ...basePlan,
        title: '<script>alert("xss")</script>',
      };

      renderWithProviders(
        <DeletePlanModal plan={maliciousPlan} isOpen onClose={vi.fn()} />,
      );

      // React automatically escapes text content, so <script> tag should not exist in DOM
      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });
  });
});
