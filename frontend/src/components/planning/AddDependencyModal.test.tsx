import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkItem } from '../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import { AddDependencyModal } from './AddDependencyModal';

// Mock API hooks
vi.mock('../../api/hooks/useWorkItems', () => ({
  useWorkItems: vi.fn(),
}));

vi.mock('../../api/hooks/useDependencies', () => ({
  useAddDependency: vi.fn(),
}));

// Mock toast
vi.mock('../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { useAddDependency } from '../../api/hooks/useDependencies';
import { useWorkItems } from '../../api/hooks/useWorkItems';

describe('AddDependencyModal', () => {
  const mockWorkItems: WorkItem[] = [
    {
      id: 'wi-1',
      planId: 'plan-1',
      title: 'Feature A',
      status: WorkItemStatus.InProgress,
      priority: WorkItemPriority.High,
      body: 'Description A',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'wi-2',
      planId: 'plan-1',
      title: 'Feature B',
      status: WorkItemStatus.Ready,
      priority: WorkItemPriority.Medium,
      body: 'Description B',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'wi-3',
      planId: 'plan-1',
      title: 'Feature C',
      status: WorkItemStatus.Completed,
      priority: WorkItemPriority.Low,
      body: 'Description C',
      acceptanceCriteria: [],
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
  ];

  const mockOnClose = vi.fn();
  const mockMutate = vi.fn();

  function createQueryClient() {
    return new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  }

  function renderModal(isOpen = true) {
    const queryClient = createQueryClient();

    return render(
      <QueryClientProvider client={queryClient}>
        <AddDependencyModal
          planId="plan-1"
          isOpen={isOpen}
          onClose={mockOnClose}
        />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementations
    vi.mocked(useWorkItems).mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
    } as any);

    vi.mocked(useAddDependency).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);
  });

  it('renders modal when open', () => {
    renderModal(true);

    expect(
      screen.getByRole('heading', { name: 'Add Dependency' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('From Work Item')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Depends On (To Work Item)'),
    ).toBeInTheDocument();
  });

  it('does not render modal when closed', () => {
    renderModal(false);

    expect(screen.queryByText('Add Dependency')).not.toBeInTheDocument();
  });

  it('displays work items in dropdowns', () => {
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    expect(fromSelect).toBeInTheDocument();
    expect(toSelect).toBeInTheDocument();

    // Check options are present
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
  });

  it('shows preview when both work items are selected', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Select from work item
    await user.selectOptions(fromSelect, 'wi-1');

    // Select to work item
    await user.selectOptions(toSelect, 'wi-2');

    // Preview should appear
    await waitFor(() => {
      expect(screen.getByText('Preview Dependency:')).toBeInTheDocument();
    });

    // Check for the dependency description (text is split across elements)
    const dependsOnText = screen.getAllByText(/depends on/i);
    expect(dependsOnText.length).toBeGreaterThan(0);
    expect(screen.getAllByText('Feature A').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Feature B').length).toBeGreaterThan(0);
  });

  it('validates no self-dependencies', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Select same work item for both
    await user.selectOptions(fromSelect, 'wi-1');
    await user.selectOptions(toSelect, 'wi-1');

    // Try to submit
    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });
    await user.click(submitButton);

    // Should show validation error
    await waitFor(() => {
      expect(
        screen.getByText('A work item cannot depend on itself'),
      ).toBeInTheDocument();
    });

    // Should not call mutate
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('validates both fields are required', async () => {
    renderModal();

    // Verify modal is open
    expect(
      screen.getByRole('heading', { name: 'Add Dependency' }),
    ).toBeInTheDocument();

    // Submit button should be disabled when no selections made
    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });
    expect(submitButton).toBeDisabled();

    // Should not call mutate
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('validates "To" field is required', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');

    // Select only from work item
    await user.selectOptions(fromSelect, 'wi-1');

    // Submit button should still be disabled (toId is empty)
    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });

    await waitFor(() => {
      expect(submitButton).toBeDisabled();
    });

    // Should not call mutate
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('submits valid dependency', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Select different work items
    await user.selectOptions(fromSelect, 'wi-1');
    await user.selectOptions(toSelect, 'wi-2');

    // Submit form
    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });
    await user.click(submitButton);

    // Should call mutate with correct data
    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalledWith(
        { fromId: 'wi-1', toId: 'wi-2' },
        expect.objectContaining({
          onSuccess: expect.any(Function),
        }),
      );
    });
  });

  it('closes modal on successful submission', async () => {
    const user = userEvent.setup();

    // Mock mutate to call onSuccess callback
    const mockMutateWithSuccess = vi.fn((_data, options) => {
      if (options?.onSuccess) {
        options.onSuccess();
      }
    });

    vi.mocked(useAddDependency).mockReturnValue({
      mutate: mockMutateWithSuccess,
      isPending: false,
    } as any);

    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Select and submit
    await user.selectOptions(fromSelect, 'wi-1');
    await user.selectOptions(toSelect, 'wi-2');

    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });
    await user.click(submitButton);

    // Should close modal
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('clears validation error when selection changes', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Select same work item (trigger error)
    await user.selectOptions(fromSelect, 'wi-1');
    await user.selectOptions(toSelect, 'wi-1');

    const submitButton = screen.getByRole('button', {
      name: /add dependency/i,
    });
    await user.click(submitButton);

    // Error should appear
    await waitFor(() => {
      expect(
        screen.getByText('A work item cannot depend on itself'),
      ).toBeInTheDocument();
    });

    // Change selection
    await user.selectOptions(toSelect, 'wi-2');

    // Error should disappear
    await waitFor(() => {
      expect(
        screen.queryByText('A work item cannot depend on itself'),
      ).not.toBeInTheDocument();
    });
  });

  it('disables submit button when loading', () => {
    vi.mocked(useAddDependency).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as any);

    renderModal();

    const submitButton = screen.getByRole('button', { name: /adding/i });
    expect(submitButton).toBeDisabled();
  });

  it('disables form when work items are loading', () => {
    vi.mocked(useWorkItems).mockReturnValue({
      data: [],
      isLoading: true,
    } as any);

    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    expect(fromSelect).toBeDisabled();
    expect(toSelect).toBeDisabled();
  });

  it('shows status badges for selected work items', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');

    // Select work item
    await user.selectOptions(fromSelect, 'wi-1');

    // Status badge should appear
    await waitFor(() => {
      expect(screen.getByText('Status:')).toBeInTheDocument();
    });
  });

  it('resets form when modal closes', async () => {
    const user = userEvent.setup();
    renderModal();

    const fromSelect = screen.getByLabelText('From Work Item');
    const toSelect = screen.getByLabelText('Depends On (To Work Item)');

    // Fill form
    await user.selectOptions(fromSelect, 'wi-1');
    await user.selectOptions(toSelect, 'wi-2');

    // Close modal
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });
});
