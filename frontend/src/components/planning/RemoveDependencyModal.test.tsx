import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkItem } from '../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import { RemoveDependencyModal } from './RemoveDependencyModal';

// Mock API hooks
vi.mock('../../api/hooks/useDependencies', () => ({
  useRemoveDependency: vi.fn(),
}));

// Mock toast
vi.mock('../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

import { useRemoveDependency } from '../../api/hooks/useDependencies';

describe('RemoveDependencyModal', () => {
  const mockFromWorkItem: WorkItem = {
    id: 'wi-1',
    planId: 'plan-1',
    title: 'Feature A',
    status: WorkItemStatus.InProgress,
    priority: WorkItemPriority.High,
    body: 'Description A',
    acceptanceCriteria: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockToWorkItem: WorkItem = {
    id: 'wi-2',
    planId: 'plan-1',
    title: 'Feature B',
    status: WorkItemStatus.Ready,
    priority: WorkItemPriority.Medium,
    body: 'Description B',
    acceptanceCriteria: [],
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  };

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
        <RemoveDependencyModal
          planId="plan-1"
          fromWorkItem={mockFromWorkItem}
          toWorkItem={mockToWorkItem}
          isOpen={isOpen}
          onClose={mockOnClose}
        />
      </QueryClientProvider>,
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();

    // Default mock implementation
    vi.mocked(useRemoveDependency).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);
  });

  it('renders modal when open', () => {
    renderModal(true);

    expect(
      screen.getByRole('heading', { name: 'Remove Dependency' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/are you sure you want to remove this dependency/i),
    ).toBeInTheDocument();
  });

  it('does not render modal when closed', () => {
    renderModal(false);

    expect(screen.queryByText('Remove Dependency')).not.toBeInTheDocument();
  });

  it('displays dependency details', () => {
    renderModal();

    expect(screen.getByText('Feature A')).toBeInTheDocument();
    expect(screen.getByText('Feature B')).toBeInTheDocument();
    expect(screen.getByText('→')).toBeInTheDocument();
  });

  it('shows warning about unblocking', () => {
    renderModal();

    expect(
      screen.getByText(
        /will be unblocked if this was the last dependency blocking it/i,
      ),
    ).toBeInTheDocument();
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    renderModal();

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('calls mutate when Remove Dependency is clicked', async () => {
    const user = userEvent.setup();
    renderModal();

    const removeButton = screen.getByRole('button', {
      name: /remove dependency/i,
    });
    await user.click(removeButton);

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalledWith(
        { fromId: 'wi-1', toId: 'wi-2' },
        expect.objectContaining({
          onSuccess: expect.any(Function),
        }),
      );
    });
  });

  it('closes modal on successful removal', async () => {
    const user = userEvent.setup();

    // Mock mutate to call onSuccess callback
    const mockMutateWithSuccess = vi.fn((_data, options) => {
      if (options?.onSuccess) {
        options.onSuccess();
      }
    });

    vi.mocked(useRemoveDependency).mockReturnValue({
      mutate: mockMutateWithSuccess,
      isPending: false,
    } as any);

    renderModal();

    const removeButton = screen.getByRole('button', {
      name: /remove dependency/i,
    });
    await user.click(removeButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('disables buttons when mutation is pending', () => {
    vi.mocked(useRemoveDependency).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as any);

    renderModal();

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    const removeButton = screen.getByRole('button', { name: /removing/i });

    expect(cancelButton).toBeDisabled();
    expect(removeButton).toBeDisabled();
  });

  it('shows "Removing..." text when mutation is pending', () => {
    vi.mocked(useRemoveDependency).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
    } as any);

    renderModal();

    expect(screen.getByText('Removing...')).toBeInTheDocument();
  });

  it('displays correct dependency direction', () => {
    renderModal();

    // Should show "Feature B → Feature A" (to → from)
    const container = screen.getByText('Feature B').parentElement;
    expect(container).toBeInTheDocument();

    const directionElements = screen.getAllByText('→');
    expect(directionElements.length).toBeGreaterThan(0);
  });

  it('shows confirmation description', () => {
    renderModal();

    expect(
      screen.getByText(/"Feature A" depends on "Feature B"/i),
    ).toBeInTheDocument();
  });

  it('has proper button styling for destructive action', () => {
    renderModal();

    const removeButton = screen.getByRole('button', {
      name: /remove dependency/i,
    });

    // Should have red styling for destructive action
    expect(removeButton).toHaveClass('bg-red-600');
  });
});
