import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as usePlansHooks from '../../../api/hooks/usePlans';
import * as useSyncHooks from '../../../api/hooks/useSync';
import type { Plan } from '../../../api/types/models';
import { PlanStatus } from '../../../api/types/models';
import { renderWithProviders } from '../../../test/utils';
import { SyncConfigPanel } from '../SyncConfigPanel';

// Mock hooks
vi.mock('../../../api/hooks/usePlans');
vi.mock('../../../api/hooks/useSync');

// Helper to create mock plan
function mockPlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: '123e4567-e89b-12d3-a456-426614174000',
    title: 'Test Plan',
    description: 'Test Description',
    status: PlanStatus.Active,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    version: 1,
    ...overrides,
  };
}

describe('SyncConfigPanel', () => {
  const planId = '123e4567-e89b-12d3-a456-426614174000';

  describe('Not Configured State', () => {
    it('should render configuration form when no remote ref', () => {
      const plan = mockPlan();
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      expect(screen.getByText('Sync Configuration')).toBeInTheDocument();
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
      expect(screen.getByLabelText('Project ID')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /test connection/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /save settings/i }),
      ).toBeInTheDocument();
    });

    it('should show GitLab provider by default', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const providerSelect = screen.getByLabelText('Provider');
      expect(providerSelect).toHaveValue('gitlab');
      expect(screen.getByLabelText('Project ID')).toBeInTheDocument();
      expect(
        screen.getByText('Numeric project ID from GitLab'),
      ).toBeInTheDocument();
    });

    it('should change labels when GitHub is selected', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const providerSelect = screen.getByLabelText('Provider');
      fireEvent.change(providerSelect, { target: { value: 'github' } });

      expect(screen.getByLabelText('Repository')).toBeInTheDocument();
      expect(screen.getByText('Format: owner/repository')).toBeInTheDocument();
    });
  });

  describe('Configured State', () => {
    it('should display configured GitLab project', () => {
      const plan = mockPlan({ remoteRef: 'gitlab:12345' });
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      expect(
        screen.getByText(/configured: gitlab project 12345/i),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /change settings/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /clear configuration/i }),
      ).toBeInTheDocument();
    });

    it('should display configured GitHub repository', () => {
      const plan = mockPlan({ remoteRef: 'github:facebook/react' });
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      expect(
        screen.getByText(/configured: github repository facebook\/react/i),
      ).toBeInTheDocument();
    });

    it('should show form when "Change Settings" is clicked', () => {
      const plan = mockPlan({ remoteRef: 'gitlab:12345' });
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const changeButton = screen.getByRole('button', {
        name: /change settings/i,
      });
      fireEvent.click(changeButton);

      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
      expect(screen.getByLabelText('Project ID')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
    });
  });

  describe('Test Connection', () => {
    it('should disable test button when project ID is empty', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const testButton = screen.getByRole('button', {
        name: /test connection/i,
      });
      expect(testButton).toBeDisabled();
    });

    it('should call test connection with GitLab project ID', async () => {
      const plan = mockPlan({});
      const mutateMock = vi.fn();
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: mutateMock,
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const projectIdInput = screen.getByLabelText('Project ID');
      fireEvent.change(projectIdInput, { target: { value: '12345' } });

      const testButton = screen.getByRole('button', {
        name: /test connection/i,
      });
      fireEvent.click(testButton);

      await waitFor(() => {
        expect(mutateMock).toHaveBeenCalledWith(
          { provider: 'gitlab', projectId: '12345' },
          expect.any(Object),
        );
      });
    });

    it('should show success message on successful test', async () => {
      const plan = mockPlan({});
      const mutateMock = vi.fn((_, options) => {
        if (options?.onSuccess) {
          options.onSuccess(
            {
              success: true,
              projectName: 'My GitLab Project',
              projectUrl: 'https://gitlab.com/my/project',
            },
            { provider: 'gitlab', projectId: '12345' },
            undefined,
          );
        }
      });
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: mutateMock,
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const projectIdInput = screen.getByLabelText('Project ID');
      fireEvent.change(projectIdInput, { target: { value: '12345' } });

      const testButton = screen.getByRole('button', {
        name: /test connection/i,
      });
      fireEvent.click(testButton);

      await waitFor(() => {
        expect(
          screen.getByText(
            /connection successful - found project: my gitlab project/i,
          ),
        ).toBeInTheDocument();
      });
    });

    it('should show error message on failed test', async () => {
      const plan = mockPlan({});
      const mutateMock = vi.fn((_, options) => {
        if (options?.onError) {
          options.onError(
            new Error('Repository not found'),
            { provider: 'gitlab', projectId: '99999' },
            undefined,
          );
        }
      });
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: mutateMock,
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const projectIdInput = screen.getByLabelText('Project ID');
      fireEvent.change(projectIdInput, { target: { value: '99999' } });

      const testButton = screen.getByRole('button', {
        name: /test connection/i,
      });
      fireEvent.click(testButton);

      await waitFor(() => {
        expect(
          screen.getByText(/connection failed: repository not found/i),
        ).toBeInTheDocument();
      });
    });

    it('should show validation error for invalid GitLab project ID', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const projectIdInput = screen.getByLabelText('Project ID');
      fireEvent.change(projectIdInput, { target: { value: 'abc' } });

      // Validation error should show in the input error state
      expect(
        screen.getByText(/gitlab project id must be numeric/i),
      ).toBeInTheDocument();
    });

    it('should show validation error for invalid GitHub repository', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const providerSelect = screen.getByLabelText('Provider');
      fireEvent.change(providerSelect, { target: { value: 'github' } });

      const projectIdInput = screen.getByLabelText('Repository');
      fireEvent.change(projectIdInput, { target: { value: 'invalid-format' } });

      expect(
        screen.getByText(/github repository must be in format: owner\/repo/i),
      ).toBeInTheDocument();
    });
  });

  describe('Save Settings', () => {
    it('should disable save button until test succeeds', () => {
      const plan = mockPlan({});
      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const saveButton = screen.getByRole('button', { name: /save settings/i });
      expect(saveButton).toBeDisabled();
    });

    it('should call update plan with formatted remote ref on save', async () => {
      const plan = mockPlan({});
      const updateMutateMock = vi.fn();
      const testMutateMock = vi.fn((_, options) => {
        if (options?.onSuccess) {
          options.onSuccess(
            {
              success: true,
              projectName: 'Test Project',
              projectUrl: 'https://gitlab.com/test',
            },
            { provider: 'gitlab', projectId: '12345' },
            undefined,
          );
        }
      });

      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: updateMutateMock,
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: testMutateMock,
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      // Enter project ID
      const projectIdInput = screen.getByLabelText('Project ID');
      fireEvent.change(projectIdInput, { target: { value: '12345' } });

      // Test connection
      const testButton = screen.getByRole('button', {
        name: /test connection/i,
      });
      fireEvent.click(testButton);

      // Wait for success message
      await waitFor(() => {
        expect(screen.getByText(/connection successful/i)).toBeInTheDocument();
      });

      // Save settings
      const saveButton = screen.getByRole('button', { name: /save settings/i });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(updateMutateMock).toHaveBeenCalledWith(
          { remoteRef: 'gitlab:12345' },
          expect.any(Object),
        );
      });
    });
  });

  describe('Clear Configuration', () => {
    it('should show confirmation dialog when clearing', () => {
      const plan = mockPlan({ remoteRef: 'gitlab:12345' });
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: vi.fn(),
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const clearButton = screen.getByRole('button', {
        name: /clear configuration/i,
      });
      fireEvent.click(clearButton);

      expect(confirmSpy).toHaveBeenCalledWith(
        'This will disconnect from the remote provider. Are you sure?',
      );

      confirmSpy.mockRestore();
    });

    it('should call update plan with null remote ref when confirmed', async () => {
      const plan = mockPlan({ remoteRef: 'gitlab:12345' });
      const updateMutateMock = vi.fn();
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      vi.mocked(usePlansHooks.usePlan).mockReturnValue({
        data: plan,
      } as ReturnType<typeof usePlansHooks.usePlan>);
      vi.mocked(usePlansHooks.useUpdatePlan).mockReturnValue({
        mutate: updateMutateMock,
        isPending: false,
      } as unknown as ReturnType<typeof usePlansHooks.useUpdatePlan>);
      vi.mocked(useSyncHooks.useTestConnection).mockReturnValue({
        mutate: vi.fn(),
      } as unknown as ReturnType<typeof useSyncHooks.useTestConnection>);

      renderWithProviders(<SyncConfigPanel planId={planId} />);

      const clearButton = screen.getByRole('button', {
        name: /clear configuration/i,
      });
      fireEvent.click(clearButton);

      await waitFor(() => {
        expect(updateMutateMock).toHaveBeenCalledWith(
          { remoteRef: null },
          expect.any(Object),
        );
      });

      confirmSpy.mockRestore();
    });
  });
});
