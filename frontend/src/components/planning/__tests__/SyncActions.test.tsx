/**
 * SyncActions Component Tests
 */

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Plan } from '../../../api/types/models';
import { PlanStatus } from '../../../api/types/models';
import { renderWithProviders } from '../../../test/utils';
import { SyncActions } from '../SyncActions';

// Mock hooks
vi.mock('../../../api/hooks/usePlans', () => ({
  usePlan: vi.fn(),
}));

vi.mock('../../../api/hooks/useSync', () => ({
  usePublishPlan: vi.fn(),
  usePullPlan: vi.fn(),
  useSyncPlan: vi.fn(),
  useResolveConflicts: vi.fn(),
}));

// Import mocked hooks
import { usePlan } from '../../../api/hooks/usePlans';
import {
  usePublishPlan,
  usePullPlan,
  useResolveConflicts,
  useSyncPlan,
} from '../../../api/hooks/useSync';

/**
 * Helper to create mock plan
 */
function createMockPlan(remoteRef?: string | null): Plan {
  const plan: Plan = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    title: 'Test Plan',
    status: PlanStatus.Active,
    createdAt: new Date('2026-02-01'),
    updatedAt: new Date('2026-02-10'),
    version: 1,
  };

  // Conditionally add remoteRef to avoid exactOptionalPropertyTypes issue
  if (remoteRef !== undefined) {
    return { ...plan, remoteRef };
  }

  return plan;
}

/**
 * Default mock mutation object
 */
function createMockMutation(overrides = {}) {
  return {
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
    isIdle: false,
    isPaused: false,
    data: undefined,
    error: null,
    reset: vi.fn(),
    status: 'idle' as const,
    variables: undefined,
    context: undefined,
    failureCount: 0,
    failureReason: null,
    mutateAsync: vi.fn(),
    submittedAt: 0,
    ...overrides,
  };
}

describe('SyncActions', () => {
  const mockPlanId = '123e4567-e89b-12d3-a456-426614174000';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Not Configured State', () => {
    it('shows not configured message when plan has no remoteRef', () => {
      const plan = createMockPlan();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByText(/Configure sync settings above/i),
      ).toBeInTheDocument();
    });

    it('shows not configured message when plan remoteRef is null', () => {
      const plan = createMockPlan(null);

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByText(/Configure sync settings above/i),
      ).toBeInTheDocument();
    });

    it('does not show action buttons when not configured', () => {
      const plan = createMockPlan();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.queryByRole('button', { name: /Publish to Remote/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Pull from Remote/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /Sync/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Configured State - GitLab', () => {
    it('shows action buttons when configured with GitLab', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByRole('button', { name: /Publish to Remote/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /Pull from Remote/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /^Sync$/i }),
      ).toBeInTheDocument();
    });

    it('shows sync status indicator', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      // Should show synced status (MVP behavior)
      expect(screen.getByText(/Synced/i)).toBeInTheDocument();
    });

    it('shows last updated timestamp', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(screen.getByText(/Last updated:/i)).toBeInTheDocument();
    });

    it('shows GitLab link', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      const link = screen.getByRole('link', { name: /View in GitLab/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute('href', 'https://gitlab.com/project/12345');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });

  describe('Configured State - GitHub', () => {
    it('shows GitHub link', () => {
      const plan = createMockPlan('github:owner/repo');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      const link = screen.getByRole('link', { name: /View in GitHub/i });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute('href', 'https://github.com/owner/repo');
    });
  });

  describe('Publish Action', () => {
    it('calls publish mutation when Publish button clicked', async () => {
      const user = userEvent.setup();
      const plan = createMockPlan('gitlab:12345');
      const mockPublish = createMockMutation();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        mockPublish as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      const publishButton = screen.getByRole('button', {
        name: /Publish to Remote/i,
      });
      await user.click(publishButton);

      expect(mockPublish.mutate).toHaveBeenCalledWith({
        provider: 'gitlab',
        projectId: '12345',
      });
    });

    it('shows progress indicator when publishing', async () => {
      const user = userEvent.setup();
      const plan = createMockPlan('gitlab:12345');
      const mockPublish = createMockMutation();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        mockPublish as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      // Click publish button to trigger progress animation
      const publishButton = screen.getByRole('button', {
        name: /Publish to Remote/i,
      });
      await user.click(publishButton);

      // Progress indicator should appear after clicking
      await waitFor(() => {
        expect(screen.getByRole('progressbar')).toBeInTheDocument();
      });
    });

    it('disables buttons when publishing', () => {
      const plan = createMockPlan('gitlab:12345');
      const mockPublish = createMockMutation({ isPending: true });

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        mockPublish as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByRole('button', { name: /Publish to Remote/i }),
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: /Pull from Remote/i }),
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: /^Sync$/i })).toBeDisabled();
    });
  });

  describe('Pull Action', () => {
    it('calls pull mutation when Pull button clicked', async () => {
      const user = userEvent.setup();
      const plan = createMockPlan('gitlab:12345');
      const mockPull = createMockMutation();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        mockPull as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      const pullButton = screen.getByRole('button', {
        name: /Pull from Remote/i,
      });
      await user.click(pullButton);

      expect(mockPull.mutate).toHaveBeenCalledWith(
        {
          provider: 'gitlab',
          projectId: '12345',
        },
        expect.objectContaining({
          onSuccess: expect.any(Function),
        }),
      );
    });

    it('disables buttons when pulling', () => {
      const plan = createMockPlan('gitlab:12345');
      const mockPull = createMockMutation({ isPending: true });

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        mockPull as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByRole('button', { name: /Publish to Remote/i }),
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: /Pull from Remote/i }),
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: /^Sync$/i })).toBeDisabled();
    });
  });

  describe('Sync Action', () => {
    it('calls sync mutation when Sync button clicked', async () => {
      const user = userEvent.setup();
      const plan = createMockPlan('gitlab:12345');
      const mockSync = createMockMutation();

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        mockSync as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      const syncButton = screen.getByRole('button', { name: /^Sync$/i });
      await user.click(syncButton);

      expect(mockSync.mutate).toHaveBeenCalledWith(
        {
          provider: 'gitlab',
          projectId: '12345',
        },
        expect.objectContaining({
          onSuccess: expect.any(Function),
        }),
      );
    });

    it('disables buttons when syncing', () => {
      const plan = createMockPlan('gitlab:12345');
      const mockSync = createMockMutation({ isPending: true });

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        mockSync as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByRole('button', { name: /Publish to Remote/i }),
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: /Pull from Remote/i }),
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: /^Sync$/i })).toBeDisabled();
    });
  });

  describe('Refresh Action', () => {
    it('shows refresh button', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(
        screen.getByRole('button', { name: /Refresh/i }),
      ).toBeInTheDocument();
    });

    it('disables refresh button when syncing', () => {
      const plan = createMockPlan('gitlab:12345');
      const mockSync = createMockMutation({ isPending: true });

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        mockSync as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      renderWithProviders(<SyncActions planId={mockPlanId} />);

      expect(screen.getByRole('button', { name: /Refresh/i })).toBeDisabled();
    });
  });

  describe('Mobile Responsive', () => {
    it('uses grid layout for buttons', () => {
      const plan = createMockPlan('gitlab:12345');

      vi.mocked(usePlan).mockReturnValue({
        data: plan,
        isLoading: false,
        isError: false,
      } as ReturnType<typeof usePlan>);

      vi.mocked(usePublishPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePublishPlan>,
      );
      vi.mocked(usePullPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof usePullPlan>,
      );
      vi.mocked(useSyncPlan).mockReturnValue(
        createMockMutation() as ReturnType<typeof useSyncPlan>,
      );
      vi.mocked(useResolveConflicts).mockReturnValue(
        createMockMutation() as ReturnType<typeof useResolveConflicts>,
      );

      const { container } = renderWithProviders(
        <SyncActions planId={mockPlanId} />,
      );

      // Check for grid container with responsive classes
      const gridContainer = container.querySelector('.grid');
      expect(gridContainer).toBeInTheDocument();
      expect(gridContainer).toHaveClass('grid-cols-1', 'sm:grid-cols-3');
    });
  });
});
