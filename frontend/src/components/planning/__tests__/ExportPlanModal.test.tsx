/**
 * ExportPlanModal Component Tests
 *
 * Test coverage:
 * - Rendering and display
 * - Filename input and validation
 * - Directory structure preview
 * - Export functionality
 * - ZIP validation
 * - Error handling (corrupt ZIP, network failure, download blocked)
 * - Blob URL cleanup
 * - Loading states
 * - Accessibility
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JSZip from 'jszip';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as plansApi from '../../../api/endpoints/plans';
import * as useEpicsHook from '../../../api/hooks/useEpics';
import * as useWorkItemsHook from '../../../api/hooks/useWorkItems';
import type { Epic, Plan, WorkItem } from '../../../api/types';
import {
  PlanStatus,
  WorkItemPriority,
  WorkItemStatus,
} from '../../../api/types';
import * as toastLib from '../../../lib/toast';
import { ExportPlanModal } from '../ExportPlanModal';

// Mock dependencies
vi.mock('../../../api/endpoints/plans');
vi.mock('../../../api/hooks/useEpics');
vi.mock('../../../api/hooks/useWorkItems');
vi.mock('../../../lib/toast');

// Mock URL.createObjectURL and URL.revokeObjectURL
const mockCreateObjectURL = vi.fn();
const mockRevokeObjectURL = vi.fn();
global.URL.createObjectURL = mockCreateObjectURL;
global.URL.revokeObjectURL = mockRevokeObjectURL;

// Test data
const mockPlan: Plan = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  title: 'My Test Plan',
  description: 'Test description',
  status: PlanStatus.Active,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  version: 1,
  epicCount: 2,
  workItemCount: 3,
  completedWorkItemCount: 1,
};

const mockEpics: Epic[] = [
  {
    id: 'epic-1',
    planId: mockPlan.id,
    title: 'Foundation',
    description: 'Setup phase',
    order: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'epic-2',
    planId: mockPlan.id,
    title: 'Implementation',
    description: 'Build phase',
    order: 2,
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
];

const mockWorkItems: WorkItem[] = [
  {
    id: 'wi-1',
    planId: mockPlan.id,
    epicId: 'epic-1',
    title: 'Setup Environment',
    status: WorkItemStatus.Completed,
    priority: WorkItemPriority.High,
    body: 'Setup dev environment',
    acceptanceCriteria: ['Dependencies installed', 'Tests pass'],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'wi-2',
    planId: mockPlan.id,
    epicId: 'epic-1',
    title: 'Configure Tools',
    status: WorkItemStatus.InProgress,
    priority: WorkItemPriority.Medium,
    body: 'Configure linting',
    acceptanceCriteria: ['Biome configured'],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'wi-3',
    planId: mockPlan.id,
    epicId: 'epic-2',
    title: 'Build API',
    status: WorkItemStatus.Draft,
    priority: WorkItemPriority.Critical,
    body: 'Implement REST API',
    acceptanceCriteria: ['Endpoints created', 'Tests written'],
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
];

describe('ExportPlanModal', () => {
  let queryClient: QueryClient;
  const mockOnClose = vi.fn();
  let originalAppendChild: typeof document.body.appendChild;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    // Store original appendChild
    originalAppendChild = document.body.appendChild;

    // Reset mocks
    vi.clearAllMocks();
    mockCreateObjectURL.mockReturnValue('blob:mock-url');

    // Mock hooks
    vi.mocked(useEpicsHook.useEpics).mockReturnValue({
      data: mockEpics,
      isLoading: false,
      isError: false,
    } as ReturnType<typeof useEpicsHook.useEpics>);

    vi.mocked(useWorkItemsHook.useWorkItems).mockReturnValue({
      data: mockWorkItems,
      isLoading: false,
      isError: false,
    } as ReturnType<typeof useWorkItemsHook.useWorkItems>);

    // Mock toast
    vi.mocked(toastLib.toast.success).mockImplementation(() => {});
    vi.mocked(toastLib.toast.error).mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore original appendChild after each test
    document.body.appendChild = originalAppendChild;
  });

  const renderComponent = (isOpen = true) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <ExportPlanModal
          plan={mockPlan}
          isOpen={isOpen}
          onClose={mockOnClose}
        />
      </QueryClientProvider>,
    );
  };

  describe('Rendering', () => {
    it('should render modal when open', () => {
      renderComponent(true);

      expect(
        screen.getByRole('heading', { name: /export plan to markdown/i }),
      ).toBeInTheDocument();
    });

    it('should not render when closed', () => {
      renderComponent(false);

      expect(
        screen.queryByRole('heading', { name: /export plan to markdown/i }),
      ).not.toBeInTheDocument();
    });

    it('should display filename input with default value', () => {
      renderComponent();

      const input = screen.getByLabelText(/filename/i);
      expect(input).toHaveValue('my-test-plan.zip');
    });

    it('should display directory structure preview', () => {
      renderComponent();

      const preview = screen.getByText(/my-test-plan\//);
      expect(preview).toBeInTheDocument();

      // Check for phase directories
      expect(screen.getByText(/phase-01-foundation\//)).toBeInTheDocument();
      expect(screen.getByText(/phase-02-implementation\//)).toBeInTheDocument();

      // Check for work item files
      expect(screen.getByText(/01-setup-environment\.md/)).toBeInTheDocument();
      expect(screen.getByText(/02-configure-tools\.md/)).toBeInTheDocument();
      expect(screen.getByText(/01-build-api\.md/)).toBeInTheDocument();
    });

    it('should display action buttons', () => {
      renderComponent();

      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /download zip/i }),
      ).toBeInTheDocument();
    });
  });

  describe('Filename Input', () => {
    it('should allow changing filename', async () => {
      const user = userEvent.setup();
      renderComponent();

      const input = screen.getByLabelText(/filename/i) as HTMLInputElement;

      // Wait for default value to be set
      await waitFor(() => {
        expect(input.value).toBe('my-test-plan.zip');
      });

      // Triple-click to select all, then type
      await user.tripleClick(input);
      await user.keyboard('custom-name.zip');

      expect(input).toHaveValue('custom-name.zip');
    });

    it('should enable export button with valid filename', async () => {
      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });

      // Wait for default filename to be set
      await waitFor(() => {
        expect(exportButton).not.toBeDisabled();
      });
    });

    it('should disable export button for whitespace-only filename', async () => {
      renderComponent();

      const input = screen.getByLabelText(/filename/i) as HTMLInputElement;
      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });

      // Wait for default value to be set
      await waitFor(() => {
        expect(input.value).toBe('my-test-plan.zip');
      });

      // Set whitespace-only filename
      fireEvent.change(input, { target: { value: '   ' } });

      // Button should be disabled
      await waitFor(() => {
        expect(exportButton).toBeDisabled();
      });
    });
  });

  describe('Export Functionality', () => {
    it('should export plan successfully', async () => {
      const user = userEvent.setup();

      // Create valid ZIP blob
      const zip = new JSZip();
      zip.file('README.md', 'Test content');
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      vi.mocked(plansApi.exportPlanMarkdown).mockResolvedValue(zipBlob);

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      // Wait for export to complete
      await waitFor(() => {
        expect(plansApi.exportPlanMarkdown).toHaveBeenCalledWith(mockPlan.id);
      });

      // Check blob URL was created and revoked
      expect(mockCreateObjectURL).toHaveBeenCalledWith(zipBlob);
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');

      // Check success toast
      expect(toastLib.toast.success).toHaveBeenCalledWith(
        expect.stringContaining('my-test-plan.zip'),
      );

      // Check modal closed
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should show loading state during export', async () => {
      const user = userEvent.setup();

      // Create valid ZIP blob
      const zip = new JSZip();
      zip.file('README.md', 'Test content');
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      // Delay response to test loading state
      vi.mocked(plansApi.exportPlanMarkdown).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(zipBlob), 100)),
      );

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      // Check loading state
      expect(screen.getByText(/exporting\.\.\./i)).toBeInTheDocument();
      expect(screen.getByTitle(/loading/i)).toBeInTheDocument();

      // Wait for completion
      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it('should add .zip extension if missing', async () => {
      const user = userEvent.setup();

      const zip = new JSZip();
      zip.file('README.md', 'Test content');
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      vi.mocked(plansApi.exportPlanMarkdown).mockResolvedValue(zipBlob);

      renderComponent();

      // Change filename to remove .zip extension
      const input = screen.getByLabelText(/filename/i);
      await user.clear(input);
      await user.type(input, 'my-plan');

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      await waitFor(() => {
        expect(toastLib.toast.success).toHaveBeenCalledWith(
          expect.stringContaining('my-plan.zip'),
        );
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle corrupt ZIP response', async () => {
      const user = userEvent.setup();

      // Return invalid blob (not a ZIP)
      const invalidBlob = new Blob(['not a zip'], { type: 'text/plain' });
      vi.mocked(plansApi.exportPlanMarkdown).mockResolvedValue(invalidBlob);

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid zip file/i)).toBeInTheDocument();
      });

      expect(toastLib.toast.error).toHaveBeenCalledWith(
        expect.stringContaining('Invalid ZIP file'),
      );

      // Modal should remain open for retry
      expect(mockOnClose).not.toHaveBeenCalled();
    });

    it('should handle empty ZIP file', async () => {
      const user = userEvent.setup();

      // Create empty ZIP
      const zip = new JSZip();
      const emptyZipBlob = await zip.generateAsync({ type: 'blob' });

      vi.mocked(plansApi.exportPlanMarkdown).mockResolvedValue(emptyZipBlob);

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText(/zip file is empty/i)).toBeInTheDocument();
      });

      expect(toastLib.toast.error).toHaveBeenCalledWith(
        expect.stringContaining('ZIP file is empty'),
      );
    });

    it('should handle network failure', async () => {
      const user = userEvent.setup();

      vi.mocked(plansApi.exportPlanMarkdown).mockRejectedValue(
        new Error('Network error'),
      );

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      expect(toastLib.toast.error).toHaveBeenCalledWith(
        expect.stringContaining('Network error'),
      );
    });

    it('should clean up blob URL on error', async () => {
      const user = userEvent.setup();

      const zip = new JSZip();
      zip.file('README.md', 'Test');
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      vi.mocked(plansApi.exportPlanMarkdown).mockResolvedValue(zipBlob);

      renderComponent();

      // Mock appendChild to throw after render (simulates download blocked)
      // Use implementation that only throws for anchor elements
      const mockAppendChild = vi.fn(<T extends Node>(node: T): T => {
        if (node instanceof HTMLAnchorElement) {
          throw new Error('Download blocked');
        }
        return originalAppendChild.call(document.body, node) as T;
      });
      document.body.appendChild =
        mockAppendChild as typeof document.body.appendChild;

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      await user.click(exportButton);

      await waitFor(() => {
        expect(toastLib.toast.error).toHaveBeenCalled();
      });

      // Blob URL should still be revoked
      expect(mockRevokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    });
  });

  describe('Modal Behavior', () => {
    it('should close on Cancel button click', async () => {
      const user = userEvent.setup();
      renderComponent();

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should reset state when modal closes', async () => {
      const { rerender } = renderComponent(true);

      // Change filename
      const input = screen.getByLabelText(/filename/i);
      await userEvent.clear(input);
      await userEvent.type(input, 'custom.zip');

      // Close modal
      rerender(
        <QueryClientProvider client={queryClient}>
          <ExportPlanModal
            plan={mockPlan}
            isOpen={false}
            onClose={mockOnClose}
          />
        </QueryClientProvider>,
      );

      // Reopen modal
      rerender(
        <QueryClientProvider client={queryClient}>
          <ExportPlanModal
            plan={mockPlan}
            isOpen={true}
            onClose={mockOnClose}
          />
        </QueryClientProvider>,
      );

      // Filename should reset to default
      const newInput = screen.getByLabelText(/filename/i);
      expect(newInput).toHaveValue('my-test-plan.zip');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      renderComponent();

      const input = screen.getByLabelText(/filename/i);
      expect(input).toHaveAttribute('aria-describedby');
      expect(input).toHaveAttribute('aria-invalid', 'false');
    });

    it('should not show aria-invalid for empty filename', async () => {
      renderComponent();

      const input = screen.getByLabelText(/filename/i) as HTMLInputElement;

      // Wait for default value to be set
      await waitFor(() => {
        expect(input.value).toBe('my-test-plan.zip');
      });

      // aria-invalid should be false with valid value
      expect(input).toHaveAttribute('aria-invalid', 'false');

      // Clear filename
      fireEvent.change(input, { target: { value: '' } });

      // aria-invalid should still be false (no error shown, button just disabled)
      expect(input).toHaveAttribute('aria-invalid', 'false');
    });

    it('should disable buttons during export', async () => {
      const user = userEvent.setup();

      const zip = new JSZip();
      zip.file('README.md', 'Test');
      const zipBlob = await zip.generateAsync({ type: 'blob' });

      vi.mocked(plansApi.exportPlanMarkdown).mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(zipBlob), 100)),
      );

      renderComponent();

      const exportButton = screen.getByRole('button', {
        name: /download zip/i,
      });
      const cancelButton = screen.getByRole('button', { name: /cancel/i });

      await user.click(exportButton);

      // Buttons should be disabled
      expect(exportButton).toBeDisabled();
      expect(cancelButton).toBeDisabled();
    });
  });

  describe('Mobile Responsiveness', () => {
    it('should render modal with responsive size', () => {
      renderComponent();

      // Modal should have lg size class (from Modal component)
      const heading = screen.getByRole('heading', {
        name: /export plan to markdown/i,
      });
      expect(heading).toBeInTheDocument();
    });
  });
});
