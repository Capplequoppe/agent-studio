/**
 * Tests for ConflictResolutionModal component
 *
 * Covers:
 * - Modal rendering with conflicts
 * - Conflict count display
 * - Bulk action buttons (Resolve All as Local/Remote)
 * - Individual conflict resolution
 * - Resolve Selected button (enabled/disabled states)
 * - Cancel button
 * - Success notification
 * - Error handling
 * - Loading state
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as syncApi from '../../../api/endpoints/sync';
import type { SyncConflict } from '../../../api/types/sync';
import { ConflictResolutionModal } from '../ConflictResolutionModal';

// Mock sync API
vi.mock('../../../api/endpoints/sync', () => ({
  resolveConflicts: vi.fn(),
}));

// Mock toast
vi.mock('../../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ConflictResolutionModal', () => {
  const planId = 'plan-123';

  const mockConflicts: SyncConflict[] = [
    {
      entityType: 'epic',
      entityId: 'epic-1',
      entityTitle: 'Auth Epic',
      field: 'title',
      localValue: 'Auth Epic v1',
      remoteValue: 'Auth Epic v2',
    },
    {
      entityType: 'work_item',
      entityId: 'work-1',
      entityTitle: 'Login',
      field: 'status',
      localValue: 'ready',
      remoteValue: 'in_progress',
    },
    {
      entityType: 'work_item',
      entityId: 'work-2',
      entityTitle: 'Signup',
      field: 'description',
      localValue: 'Local description',
      remoteValue: 'Remote description',
    },
  ];

  function renderWithClient(ui: React.ReactElement) {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
    );
  }

  it('renders modal with conflict count', () => {
    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    expect(screen.getByText('3 Conflicts Detected')).toBeInTheDocument();
  });

  it('renders singular conflict count for single conflict', () => {
    const firstConflict = mockConflicts[0];
    if (!firstConflict) {
      throw new Error('Expected first conflict to exist');
    }

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={[firstConflict]}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    expect(screen.getByText('1 Conflict Detected')).toBeInTheDocument();
  });

  it('renders all conflicts in list', () => {
    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    expect(screen.getByText('Auth Epic')).toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
    expect(screen.getByText('Signup')).toBeInTheDocument();
  });

  it('renders bulk action buttons', () => {
    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Resolve All as Local' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Resolve All as Remote' }),
    ).toBeInTheDocument();
  });

  it('Resolve Selected button is disabled initially', () => {
    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    expect(resolveButton).toBeDisabled();
  });

  it('Resolve All as Local selects local for all conflicts', async () => {
    const user = userEvent.setup();

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Click Resolve All as Local
    const resolveAllLocalButton = screen.getByRole('button', {
      name: 'Resolve All as Local',
    });
    await user.click(resolveAllLocalButton);

    // Resolve Selected should now be enabled
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    expect(resolveButton).toBeEnabled();
  });

  it('Resolve All as Remote selects remote for all conflicts', async () => {
    const user = userEvent.setup();

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Click Resolve All as Remote
    const resolveAllRemoteButton = screen.getByRole('button', {
      name: 'Resolve All as Remote',
    });
    await user.click(resolveAllRemoteButton);

    // Resolve Selected should now be enabled
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    expect(resolveButton).toBeEnabled();
  });

  it('enables Resolve Selected when all conflicts resolved individually', async () => {
    const user = userEvent.setup();

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Initially disabled
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    expect(resolveButton).toBeDisabled();

    // Expand and resolve each conflict
    const expandButtons = screen.getAllByRole('button', {
      name: /Auth Epic|Login|Signup/,
    });

    for (const button of expandButtons) {
      await user.click(button);
    }

    // Select resolution for each conflict
    const localRadios = screen.getAllByLabelText('Keep Local');
    for (const radio of localRadios) {
      await user.click(radio);
    }

    // Now should be enabled
    expect(resolveButton).toBeEnabled();
  });

  it('calls API and onResolve on successful resolution', async () => {
    const user = userEvent.setup();
    const onResolve = vi.fn();

    vi.mocked(syncApi.resolveConflicts).mockResolvedValue({
      resolved: 3,
      failed: 0,
    });

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={onResolve}
      />,
    );

    // Resolve all as local
    const resolveAllLocalButton = screen.getByRole('button', {
      name: 'Resolve All as Local',
    });
    await user.click(resolveAllLocalButton);

    // Submit
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    await user.click(resolveButton);

    await waitFor(() => {
      expect(syncApi.resolveConflicts).toHaveBeenCalledWith(planId, {
        'epic-1': 'local',
        'work-1': 'local',
        'work-2': 'local',
      });
    });

    await waitFor(() => {
      expect(onResolve).toHaveBeenCalled();
    });
  });

  it('shows error notification on API failure', async () => {
    const user = userEvent.setup();
    const { toast } = await import('../../../lib/toast');

    vi.mocked(syncApi.resolveConflicts).mockRejectedValue(
      new Error('API error'),
    );

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Resolve all as local
    const resolveAllLocalButton = screen.getByRole('button', {
      name: 'Resolve All as Local',
    });
    await user.click(resolveAllLocalButton);

    // Submit
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    await user.click(resolveButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'Failed to resolve conflicts. Please try again.',
      );
    });
  });

  it('calls onClose when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={onClose}
        onResolve={vi.fn()}
      />,
    );

    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    await user.click(cancelButton);

    expect(onClose).toHaveBeenCalled();
  });

  it('shows loading state during resolution', async () => {
    const user = userEvent.setup();
    let resolvePromise:
      | ((value: { resolved: number; failed: number }) => void)
      | undefined;

    // Mock slow API response (manual control)
    vi.mocked(syncApi.resolveConflicts).mockImplementation(
      () =>
        new Promise<{ resolved: number; failed: number }>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Resolve all as local
    const resolveAllLocalButton = screen.getByRole('button', {
      name: 'Resolve All as Local',
    });
    await user.click(resolveAllLocalButton);

    // Submit
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    await user.click(resolveButton);

    // Should be disabled during loading
    expect(resolveButton).toBeDisabled();

    // Resolve the promise
    resolvePromise?.({ resolved: 3, failed: 0 });

    // Wait for mutation to complete
    await waitFor(() => {
      expect(syncApi.resolveConflicts).toHaveBeenCalled();
    });
  });

  it('disables buttons during resolution', async () => {
    const user = userEvent.setup();
    let resolvePromise:
      | ((value: { resolved: number; failed: number }) => void)
      | undefined;

    vi.mocked(syncApi.resolveConflicts).mockImplementation(
      () =>
        new Promise<{ resolved: number; failed: number }>((resolve) => {
          resolvePromise = resolve;
        }),
    );

    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={true}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    // Resolve all as local
    const resolveAllLocalButton = screen.getByRole('button', {
      name: 'Resolve All as Local',
    });
    await user.click(resolveAllLocalButton);

    // Submit
    const resolveButton = screen.getByRole('button', {
      name: 'Resolve Selected',
    });
    await user.click(resolveButton);

    // Bulk action buttons should be disabled during loading
    expect(resolveAllLocalButton).toBeDisabled();

    const resolveAllRemoteButton = screen.getByRole('button', {
      name: 'Resolve All as Remote',
    });
    expect(resolveAllRemoteButton).toBeDisabled();

    // Cancel button should be disabled during loading
    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    expect(cancelButton).toBeDisabled();

    // Resolve the promise
    resolvePromise?.({ resolved: 3, failed: 0 });

    // Wait for mutation to complete
    await waitFor(() => {
      expect(syncApi.resolveConflicts).toHaveBeenCalled();
    });
  });

  it('does not render when isOpen is false', () => {
    renderWithClient(
      <ConflictResolutionModal
        planId={planId}
        conflicts={mockConflicts}
        isOpen={false}
        onClose={vi.fn()}
        onResolve={vi.fn()}
      />,
    );

    expect(screen.queryByText('3 Conflicts Detected')).not.toBeInTheDocument();
  });
});
