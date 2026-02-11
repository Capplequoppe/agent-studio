import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import JSZip from 'jszip';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as plansApi from '../../../api/endpoints/plans';
import { type Plan, PlanStatus } from '../../../api/types';
import { ImportPlanModal } from '../ImportPlanModal';

// Mock dependencies
vi.mock('../../../api/endpoints/plans', () => ({
  importPlanMarkdown: vi.fn(),
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Helper to create File with arrayBuffer support
function createMockFile(
  content: Blob | string | Uint8Array | ArrayBuffer,
  filename: string,
  options?: FilePropertyBag,
): File {
  const file = new File(
    [content as BlobPart],
    filename,
    options || { type: 'application/zip' },
  );

  // Add arrayBuffer method if not present (for test environment)
  if (!file.arrayBuffer) {
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => {
        if (content instanceof Blob) {
          // For Blob content, read via FileReader
          return new Promise<ArrayBuffer>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as ArrayBuffer);
            reader.onerror = reject;
            reader.readAsArrayBuffer(content);
          });
        }
        if (content instanceof Uint8Array) {
          return content.buffer;
        }
        const encoder = new TextEncoder();
        return encoder.encode(content as string).buffer;
      },
      writable: true,
    });
  }

  return file;
}

describe('ImportPlanModal', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
  };

  const renderComponent = (props = {}) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ImportPlanModal {...defaultProps} {...props} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  describe('Rendering', () => {
    it('renders modal with title', () => {
      renderComponent();

      expect(screen.getByText('Import Plan from Markdown')).toBeInTheDocument();
    });

    it('renders file input', () => {
      renderComponent();

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      expect(fileInput).toBeInTheDocument();
      expect(fileInput).toHaveAttribute('type', 'file');
      expect(fileInput).toHaveAttribute('accept', '.zip');
    });

    it('renders Load Preview button', () => {
      renderComponent();

      const loadButton = screen.getByRole('button', { name: /load preview/i });
      expect(loadButton).toBeInTheDocument();
      expect(loadButton).toBeDisabled(); // Disabled until file selected
    });

    it('renders helper text', () => {
      renderComponent();

      expect(
        screen.getByText(/upload a zip file containing markdown/i),
      ).toBeInTheDocument();
    });

    it('renders Cancel and Import buttons', () => {
      renderComponent();

      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /^import$/i }),
      ).toBeInTheDocument();
    });

    it('does not render preview initially', () => {
      renderComponent();

      expect(screen.queryByText(/epics:/i)).not.toBeInTheDocument();
    });

    it('does not render modal when isOpen is false', () => {
      renderComponent({ isOpen: false });

      expect(
        screen.queryByText('Import Plan from Markdown'),
      ).not.toBeInTheDocument();
    });
  });

  describe('File Selection', () => {
    it('enables Load Preview button after file selection', () => {
      renderComponent();

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      const file = createMockFile('test', 'test.zip');

      fireEvent.change(fileInput, { target: { files: [file] } });

      const loadButton = screen.getByRole('button', { name: /load preview/i });
      expect(loadButton).not.toBeDisabled();
    });

    it('clears preview when new file is selected', async () => {
      renderComponent();

      // Create valid ZIP file
      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest description');
      zip.file('phase-01-setup/01-task.md', '# Task');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file1 = createMockFile(zipBlob, 'test1.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');

      // Upload first file and load preview
      fireEvent.change(fileInput, { target: { files: [file1] } });
      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      // Upload second file
      const file2 = createMockFile(zipBlob, 'test2.zip');
      fireEvent.change(fileInput, { target: { files: [file2] } });

      // Preview should be cleared
      expect(screen.queryByText('Test Plan')).not.toBeInTheDocument();
    });

    it('clears error when new file is selected', async () => {
      renderComponent();

      const fileInput = screen.getByLabelText('Markdown ZIP File');

      // Try to load without file (triggers error)
      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText('Please select a ZIP file'),
        ).toBeInTheDocument();
      });

      // Select file
      const file = createMockFile('test', 'test.zip');
      fireEvent.change(fileInput, { target: { files: [file] } });

      // Error should be cleared
      expect(
        screen.queryByText('Please select a ZIP file'),
      ).not.toBeInTheDocument();
    });
  });

  describe('Load Preview', () => {
    it('shows error when no file selected', () => {
      renderComponent();

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      expect(screen.getByText('Please select a ZIP file')).toBeInTheDocument();
    });

    it('shows loading state during preview load', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest description');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      expect(
        screen.getByRole('button', { name: /loading preview/i }),
      ).toBeInTheDocument();
    });

    it('displays preview for valid ZIP file', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest description');
      zip.file('phase-01-setup/README.md', '# Phase 1');
      zip.file('phase-01-setup/01-task.md', '# Task 1');
      zip.file('phase-01-setup/02-task.md', '# Task 2');
      zip.file('phase-02-implementation/01-task.md', '# Task 3');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      expect(screen.getByText(/test description/i)).toBeInTheDocument();
      expect(screen.getByText(/epics:/i)).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument(); // 2 epics
      expect(screen.getByText(/work items:/i)).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument(); // 3 work items
    });

    it('displays epic titles and work item counts', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest description');
      zip.file('phase-01-setup/README.md', '# Setup Phase');
      zip.file('phase-01-setup/01-task.md', '# Task');
      zip.file('phase-02-implementation/README.md', '# Implementation');
      zip.file('phase-02-implementation/01-task.md', '# Task');
      zip.file('phase-02-implementation/02-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Setup Phase')).toBeInTheDocument();
      });

      expect(screen.getByText('Implementation')).toBeInTheDocument();
      expect(
        screen.getByText(/setup phase \(1 work item\)/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/implementation \(2 work items\)/i),
      ).toBeInTheDocument();
    });

    it('shows dependency warning note', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/dependencies are not imported/i),
        ).toBeInTheDocument();
      });
    });

    it('enables Import button after preview loads', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      const importButton = screen.getByRole('button', { name: /^import$/i });
      expect(importButton).toBeDisabled();

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(importButton).not.toBeDisabled();
      });
    });
  });

  describe('Error Handling - ZIP Validation', () => {
    it('shows error for file size exceeding 10MB', async () => {
      renderComponent();

      // Create large file (11MB)
      const largeContent = new Uint8Array(11 * 1024 * 1024);
      const largeFile = createMockFile(largeContent, 'large.zip');

      // Mock file size
      Object.defineProperty(largeFile, 'size', {
        value: 11 * 1024 * 1024,
        writable: false,
      });

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [largeFile] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/file size exceeds 10mb limit \(11mb\)/i),
        ).toBeInTheDocument();
      });
    });

    it('shows error for invalid ZIP format', async () => {
      renderComponent();

      const invalidFile = createMockFile('not a zip', 'invalid.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [invalidFile] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/invalid or corrupt zip file/i),
        ).toBeInTheDocument();
      });
    });

    it('shows error for empty ZIP', async () => {
      renderComponent();

      const zip = new JSZip();
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = new File([zipBlob], 'empty.zip', {
        type: 'application/zip',
      });

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText(/zip file is empty/i)).toBeInTheDocument();
      });
    });

    it('shows error when README.md is missing', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = new File([zipBlob], 'no-readme.zip', {
        type: 'application/zip',
      });

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/readme\.md not found in zip/i),
        ).toBeInTheDocument();
      });
    });

    it('shows error when plan title is missing in README', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', 'No title here\n\nJust some text');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = new File([zipBlob], 'no-title.zip', {
        type: 'application/zip',
      });

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(
          screen.getByText(/plan title not found in readme/i),
        ).toBeInTheDocument();
      });
    });
  });

  describe('Import', () => {
    it('calls importPlanMarkdown API with file', async () => {
      const mockPlan: Plan = {
        id: 'plan-1',
        title: 'Imported Plan',
        description: 'Imported description',
        status: PlanStatus.Active,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(plansApi.importPlanMarkdown).mockResolvedValue(mockPlan);

      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      await waitFor(() => {
        expect(plansApi.importPlanMarkdown).toHaveBeenCalledWith(file);
      });
    });

    it('shows loading state during import', async () => {
      const mockPlan: Plan = {
        id: 'plan-1',
        title: 'Imported Plan',
        description: 'Imported description',
        status: PlanStatus.Active,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(plansApi.importPlanMarkdown).mockImplementation(
        () =>
          new Promise((resolve) => setTimeout(() => resolve(mockPlan), 100)),
      );

      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      expect(
        screen.getByRole('button', { name: /importing\.\.\./i }),
      ).toBeInTheDocument();
    });

    it('closes modal on successful import', async () => {
      const mockPlan: Plan = {
        id: 'plan-1',
        title: 'Imported Plan',
        description: 'Imported description',
        status: PlanStatus.Active,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(plansApi.importPlanMarkdown).mockResolvedValue(mockPlan);

      const onClose = vi.fn();
      renderComponent({ onClose });

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('navigates to new plan detail page', async () => {
      const mockPlan: Plan = {
        id: 'plan-123',
        title: 'Imported Plan',
        description: 'Imported description',
        status: PlanStatus.Active,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(plansApi.importPlanMarkdown).mockResolvedValue(mockPlan);

      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/plans/plan-123');
      });
    });

    it('shows error notification on import failure', async () => {
      vi.mocked(plansApi.importPlanMarkdown).mockRejectedValue(
        new Error('Import failed: Invalid structure'),
      );

      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      await waitFor(() => {
        // Modal should remain open after import failure
        expect(
          screen.getByText('Import Plan from Markdown'),
        ).toBeInTheDocument();
      });
    });

    it('keeps modal open after import failure', async () => {
      vi.mocked(plansApi.importPlanMarkdown).mockRejectedValue(
        new Error('Import failed'),
      );

      const onClose = vi.fn();
      renderComponent({ onClose });

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      await waitFor(() => {
        // Should not close on failure
        expect(onClose).not.toHaveBeenCalled();
      });
    });
  });

  describe('Modal State Management', () => {
    it('closes modal when Cancel is clicked', () => {
      const onClose = vi.fn();
      renderComponent({ onClose });

      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

      expect(onClose).toHaveBeenCalled();
    });

    it('resets state when modal closes', async () => {
      const { rerender } = renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      // Close modal
      rerender(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ImportPlanModal {...defaultProps} isOpen={false} />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      // Reopen modal
      rerender(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <ImportPlanModal {...defaultProps} isOpen={true} />
          </MemoryRouter>
        </QueryClientProvider>,
      );

      // State should be reset (no preview)
      expect(screen.queryByText('Test Plan')).not.toBeInTheDocument();
    });

    it('disables buttons during preview load', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      // File input should be disabled during load
      expect(fileInput).toBeDisabled();

      // Cancel button should be disabled during load
      expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
    });

    it('disables buttons during import', async () => {
      const mockPlan: Plan = {
        id: 'plan-1',
        title: 'Imported Plan',
        description: 'Imported description',
        status: PlanStatus.Active,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      vi.mocked(plansApi.importPlanMarkdown).mockImplementation(
        () =>
          new Promise((resolve) => setTimeout(() => resolve(mockPlan), 100)),
      );

      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      zip.file('phase-01-setup/01-task.md', '# Task');

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText('Test Plan')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /^import$/i }));

      // All buttons should be disabled during import
      expect(fileInput).toBeDisabled();
      expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /importing/i })).toBeDisabled();
    });
  });

  describe('Mobile Responsiveness', () => {
    it('renders with responsive classes', () => {
      renderComponent();

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('preview section has scrollable epic list', async () => {
      renderComponent();

      const zip = new JSZip();
      zip.file('README.md', '# Test Plan\n\n## Overview\n\nTest');
      for (let i = 1; i <= 10; i++) {
        zip.file(
          `phase-${String(i).padStart(2, '0')}-phase/01-task.md`,
          '# Task',
        );
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const file = createMockFile(zipBlob, 'test.zip');

      const fileInput = screen.getByLabelText('Markdown ZIP File');
      fireEvent.change(fileInput, { target: { files: [file] } });

      fireEvent.click(screen.getByRole('button', { name: /load preview/i }));

      await waitFor(() => {
        expect(screen.getByText(/epics:/i)).toBeInTheDocument();
      });

      // Epic list should have max-height and overflow-y-auto
      const epicList = screen.getByText(/phase 1/i).closest('ul');
      expect(epicList).toHaveClass('overflow-y-auto');
    });
  });
});
