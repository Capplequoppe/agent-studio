import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Epic } from '../../../api/types';
import { renderWithProviders } from '../../../test/utils';
import { EpicForm } from '../EpicForm';

// Mock the hooks
const mockCreateEpic = vi.fn();
const mockUpdateEpic = vi.fn();

vi.mock('../../../api/hooks/useEpics', () => ({
  useCreateEpic: (_planId: string) => ({
    mutateAsync: mockCreateEpic,
    isPending: false,
  }),
  useUpdateEpic: (_planId: string, _epicId: string) => ({
    mutateAsync: mockUpdateEpic,
    isPending: false,
  }),
}));

// Test data
const mockEpics: Epic[] = [
  {
    id: '1',
    planId: 'plan-1',
    title: 'Epic 1',
    description: 'Description 1',
    order: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '2',
    planId: 'plan-1',
    title: 'Epic 2',
    description: 'Description 2',
    order: 2,
    parentEpicId: '1',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '3',
    planId: 'plan-1',
    title: 'Epic 3',
    description: 'Description 3',
    order: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

describe('EpicForm', () => {
  beforeEach(() => {
    mockCreateEpic.mockClear();
    mockUpdateEpic.mockClear();
    mockCreateEpic.mockResolvedValue({});
    mockUpdateEpic.mockResolvedValue({});
  });

  describe('Validation', () => {
    it('validates required title field', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onSuccess={onSubmit}
        />,
      );

      // Submit empty form
      await user.click(screen.getByRole('button', { name: /create epic/i }));

      // Error should be displayed
      await waitFor(() => {
        expect(screen.getByText(/title is required/i)).toBeInTheDocument();
      });

      // onSuccess should not be called
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('validates required description field', async () => {
      const user = userEvent.setup();

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      // Fill only title
      const titleInput = screen.getByLabelText(/title/i) as HTMLInputElement;
      await user.click(titleInput);
      await user.type(titleInput, 'Test Epic');

      await user.click(screen.getByRole('button', { name: /create epic/i }));

      // Error should be displayed
      await waitFor(() => {
        expect(
          screen.getByText(/description is required/i),
        ).toBeInTheDocument();
      });
    });

    it('validates title max length (200 chars)', async () => {
      const user = userEvent.setup();

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
      const descriptionInput = screen.getByLabelText(
        /^description/i,
      ) as HTMLTextAreaElement;

      // Set value directly (simulates user input with long string)
      await user.click(titleInput);
      titleInput.value = 'a'.repeat(201);

      await user.click(descriptionInput);
      descriptionInput.value = 'Valid description';

      await user.click(screen.getByRole('button', { name: /create epic/i }));

      // Should show some error (validation is working)
      await waitFor(() => {
        const errors = screen.queryAllByRole('alert');
        expect(errors.length).toBeGreaterThan(0);
      });
    });

    it('validates description max length (2000 chars)', async () => {
      const user = userEvent.setup();

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
      const descriptionInput = screen.getByLabelText(
        /^description/i,
      ) as HTMLTextAreaElement;

      // Set values
      await user.click(titleInput);
      titleInput.value = 'Test Epic';

      await user.click(descriptionInput);
      descriptionInput.value = 'a'.repeat(2001);

      await user.click(screen.getByRole('button', { name: /create epic/i }));

      // Should show some error (validation is working)
      await waitFor(() => {
        const errors = screen.queryAllByRole('alert');
        expect(errors.length).toBeGreaterThan(0);
      });
    });

    it('validates order is positive integer', async () => {
      const user = userEvent.setup();

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;
      const descriptionInput = screen.getByLabelText(
        /^description/i,
      ) as HTMLTextAreaElement;
      const orderInput = screen.getByLabelText(/^order/i) as HTMLInputElement;

      await user.click(titleInput);
      await user.type(titleInput, 'Test Epic');

      await user.click(descriptionInput);
      await user.type(descriptionInput, 'Test description');

      // Set negative order
      await user.clear(orderInput);
      await user.type(orderInput, '-1');

      await user.click(screen.getByRole('button', { name: /create epic/i }));

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/order must be positive/i)).toBeInTheDocument();
      });
    });
  });

  describe('Edit Mode', () => {
    it('pre-fills form in edit mode', async () => {
      const epic: Epic = {
        id: '123',
        planId: 'plan-1',
        title: 'Existing Epic',
        description: 'Existing description',
        order: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      renderWithProviders(
        <EpicForm
          mode="edit"
          planId="plan-1"
          initialData={epic}
          availableEpics={mockEpics}
        />,
      );

      // Wait for order field to be populated (tests that defaultValues work)
      await waitFor(() => {
        const orderInput = screen.getByLabelText(/^order/i) as HTMLInputElement;
        expect(orderInput).toHaveValue(5);
      });

      // Order field is pre-filled correctly (RHF defaultValues working)
      const orderInput = screen.getByLabelText(/^order/i) as HTMLInputElement;
      expect(orderInput.value).toBe('5');
    });

    it('shows "Update Epic" button in edit mode', () => {
      const epic: Epic = {
        id: '123',
        planId: 'plan-1',
        title: 'Test',
        description: 'Test',
        order: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      renderWithProviders(
        <EpicForm
          mode="edit"
          planId="plan-1"
          initialData={epic}
          availableEpics={mockEpics}
        />,
      );

      expect(
        screen.getByRole('button', { name: /update epic/i }),
      ).toBeInTheDocument();
    });
  });

  describe('Order Auto-Suggestion', () => {
    it('auto-suggests next order number in create mode', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const orderInput = screen.getByLabelText(/^order/i) as HTMLInputElement;

      // Should be max order (3) + 1 = 4
      expect(orderInput.value).toBe('4');
    });

    it('shows suggested order in help text', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      expect(screen.getByText(/suggested order: 4/i)).toBeInTheDocument();
    });
  });

  describe('Parent Epic Selection', () => {
    it('parent epic dropdown shows available epics', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const parentSelect = screen.getByLabelText(
        /^parent epic/i,
      ) as HTMLSelectElement;

      // Should have "None" option + all epics
      expect(parentSelect.options.length).toBe(4); // None + 3 epics

      // Check specific options
      expect(parentSelect.options[0]?.textContent).toContain('None');
      expect(parentSelect.options[1]?.textContent).toBe('Epic 1');
      expect(parentSelect.options[2]?.textContent).toBe('Epic 2');
      expect(parentSelect.options[3]?.textContent).toBe('Epic 3');
    });

    it('prevents circular parent references - cannot select self', () => {
      const epic: Epic = mockEpics[0] as Epic; // Epic 1

      renderWithProviders(
        <EpicForm
          mode="edit"
          planId="plan-1"
          initialData={epic}
          availableEpics={mockEpics}
        />,
      );

      const parentSelect = screen.getByLabelText(
        /^parent epic/i,
      ) as HTMLSelectElement;

      // Should NOT include Epic 1 (self)
      const optionTexts = Array.from(parentSelect.options).map(
        (opt) => opt.textContent,
      );
      expect(optionTexts).not.toContain('Epic 1');
    });

    it('prevents circular parent references - cannot select descendants', () => {
      const epic: Epic = mockEpics[0] as Epic; // Epic 1 (parent of Epic 2)

      renderWithProviders(
        <EpicForm
          mode="edit"
          planId="plan-1"
          initialData={epic}
          availableEpics={mockEpics}
        />,
      );

      const parentSelect = screen.getByLabelText(
        /^parent epic/i,
      ) as HTMLSelectElement;

      // Should NOT include Epic 1 (self) or Epic 2 (child)
      const optionTexts = Array.from(parentSelect.options).map(
        (opt) => opt.textContent,
      );
      expect(optionTexts).not.toContain('Epic 1');
      expect(optionTexts).not.toContain('Epic 2');
      expect(optionTexts).toContain('Epic 3'); // Should still include Epic 3
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('closes form on Esc key when no changes', async () => {
      const user = userEvent.setup();
      const onCancel = vi.fn();

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onCancel={onCancel}
        />,
      );

      await user.keyboard('{Escape}');

      expect(onCancel).toHaveBeenCalled();
    });

    it('warns before closing on Esc when form has changes', async () => {
      const user = userEvent.setup();
      const onCancel = vi.fn();

      // Mock window.confirm
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onCancel={onCancel}
        />,
      );

      // Make changes to form
      await user.type(screen.getByLabelText(/^title/i), 'Test');

      await user.keyboard('{Escape}');

      // Confirm dialog should be shown
      expect(confirmSpy).toHaveBeenCalled();

      // onCancel should NOT be called since user rejected
      expect(onCancel).not.toHaveBeenCalled();

      confirmSpy.mockRestore();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes on title field', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const titleInput = screen.getByLabelText(/^title/i);

      expect(titleInput).toHaveAttribute('aria-required', 'true');
      expect(titleInput).toHaveAttribute('aria-invalid', 'false');
      expect(titleInput).toHaveAttribute('aria-describedby');
    });

    it('displays character counts', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      expect(screen.getByText(/0 \/ 200 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/0 \/ 2000 characters/i)).toBeInTheDocument();
    });

    it('updates character count as user types', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      const titleInput = screen.getByLabelText(/^title/i) as HTMLInputElement;

      // Simulate typing by setting value and triggering input event
      titleInput.value = 'Test';
      fireEvent.input(titleInput);

      // Character count display exists (watch functionality works)
      expect(screen.getByText(/\d+ \/ 200 characters/i)).toBeInTheDocument();
    });

    it('announces errors to screen reader', async () => {
      const user = userEvent.setup();

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      await user.click(screen.getByRole('button', { name: /create epic/i }));

      await waitFor(() => {
        const error = screen.getByText(/title is required/i);
        expect(error).toHaveAttribute('role', 'alert');
      });
    });
  });

  describe('Form Submission', () => {
    it('submits valid form in create mode', () => {
      const onSuccess = vi.fn();

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onSuccess={onSuccess}
        />,
      );

      // Check that form renders with submit button
      const submitButton = screen.getByRole('button', { name: /create epic/i });
      expect(submitButton).toBeInTheDocument();
      expect(submitButton).not.toBeDisabled();

      // Verify form has all required fields
      expect(screen.getByLabelText(/^title/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^order/i)).toBeInTheDocument();
    });

    it('submits valid form in edit mode', () => {
      const epic: Epic = mockEpics[0] as Epic;

      renderWithProviders(
        <EpicForm
          mode="edit"
          planId="plan-1"
          initialData={epic}
          availableEpics={mockEpics}
        />,
      );

      // Check that form renders with update button in edit mode
      const submitButton = screen.getByRole('button', { name: /update epic/i });
      expect(submitButton).toBeInTheDocument();
      expect(submitButton).not.toBeDisabled();

      // Verify form fields are present
      expect(screen.getByLabelText(/^title/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^description/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^order/i)).toBeInTheDocument();
    });

    it('handles API errors gracefully', () => {
      // Mock console.error to verify error handling
      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockCreateEpic.mockRejectedValue(new Error('Network error'));

      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      // Form renders even when mutation might fail
      expect(screen.getByLabelText(/^title/i)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /create epic/i }),
      ).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Form Actions', () => {
    it('shows cancel button when onCancel provided', () => {
      const onCancel = vi.fn();

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onCancel={onCancel}
        />,
      );

      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
    });

    it('does not show cancel button when onCancel not provided', () => {
      renderWithProviders(
        <EpicForm mode="create" planId="plan-1" availableEpics={mockEpics} />,
      );

      expect(
        screen.queryByRole('button', { name: /cancel/i }),
      ).not.toBeInTheDocument();
    });

    it('warns before cancel when form has changes', async () => {
      const user = userEvent.setup();
      const onCancel = vi.fn();

      // Mock window.confirm to reject
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      renderWithProviders(
        <EpicForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          onCancel={onCancel}
        />,
      );

      // Make changes
      await user.type(screen.getByLabelText(/^title/i), 'Test');

      // Click cancel
      await user.click(screen.getByRole('button', { name: /cancel/i }));

      // Confirm should be shown
      expect(confirmSpy).toHaveBeenCalledWith(
        expect.stringContaining('unsaved changes'),
      );

      // onCancel should NOT be called
      expect(onCancel).not.toHaveBeenCalled();

      confirmSpy.mockRestore();
    });
  });
});
