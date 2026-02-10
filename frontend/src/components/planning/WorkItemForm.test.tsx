import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as workItemHooks from '../../api/hooks/useWorkItems';
import {
  type Epic,
  type WorkItem,
  WorkItemPriority,
  WorkItemStatus,
} from '../../api/types';
import { WorkItemForm } from './WorkItemForm';

// Mock hooks
vi.mock('../../api/hooks/useWorkItems');
vi.mock('../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

// Helper to create mock mutation return value
function createMockMutation(mutateAsync: any = vi.fn()) {
  return {
    mutateAsync,
    mutate: vi.fn(),
    isPending: false,
    isSuccess: false,
    isError: false,
    data: undefined,
    error: null,
    reset: vi.fn(),
    variables: undefined,
  } as any;
}

// Mock epics
const mockEpics: Epic[] = [
  {
    id: 'epic-1',
    planId: 'plan-1',
    title: 'Epic 1',
    description: 'First epic',
    order: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'epic-2',
    planId: 'plan-1',
    title: 'Epic 2',
    description: 'Second epic',
    order: 2,
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
];

// Mock work item
const mockWorkItem: WorkItem = {
  id: 'work-item-1',
  planId: 'plan-1',
  epicId: 'epic-1',
  title: 'Test Work Item',
  status: WorkItemStatus.Ready,
  priority: WorkItemPriority.Medium,
  body: '# Test Body\n\nThis is a test body',
  acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
  metadata: {
    files: ['src/file1.ts', 'src/file2.ts'],
    testCases: 'Test case 1',
    additionalNotes: 'Additional notes',
    architectureNotes: 'Architecture notes',
  },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

describe('WorkItemForm', () => {
  // Set up default mocks for all hooks
  beforeEach(() => {
    vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
      createMockMutation(),
    );
    vi.mocked(workItemHooks.useUpdateWorkItem).mockReturnValue(
      createMockMutation(),
    );
  });

  describe('Create Mode', () => {
    it('renders form with empty fields', () => {
      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      expect(screen.getByLabelText(/^Title/)).toHaveValue('');
      expect(screen.getByLabelText(/^Epic/)).toHaveValue('');
      expect(screen.getByLabelText(/^Body/)).toHaveValue('');
      expect(
        screen.getByText('Add at least one acceptance criterion'),
      ).toBeInTheDocument();
    });

    it('validates required fields', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Submit without filling fields
      const submitButton = screen.getByRole('button', {
        name: /Create work item/i,
      });
      await user.click(submitButton);

      // Check for validation errors
      await waitFor(() => {
        expect(screen.getByText('Title is required')).toBeInTheDocument();
      });
    });

    it('submits form with valid data', async () => {
      const user = userEvent.setup();
      const mockMutateAsync = vi.fn().mockResolvedValue({});
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(mockMutateAsync),
      );

      const onSuccess = vi.fn();

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
          onSuccess={onSuccess}
        />,
      );

      // Fill in required fields
      const titleInput = screen.getByLabelText(/^Title/);
      await user.type(titleInput, 'New Work Item');

      // Wait for title to update
      await waitFor(() => {
        expect(titleInput).toHaveValue('New Work Item');
      });

      const epicSelect = screen.getByLabelText(/^Epic/);
      await user.selectOptions(epicSelect, 'epic-1');
      expect(epicSelect).toHaveValue('epic-1');

      await user.click(screen.getByLabelText('Medium'));

      const bodyTextarea = screen.getByLabelText(/^Body/);
      await user.type(bodyTextarea, '# Body\n\nTest body');

      // Wait for body to update
      await waitFor(() => {
        expect(bodyTextarea).toHaveValue('# Body\n\nTest body');
      });

      // Add acceptance criterion
      const criterionInput = screen.getByPlaceholderText(
        /Enter acceptance criterion/,
      );
      await user.type(criterionInput, 'Test criterion');
      await user.click(screen.getByRole('button', { name: /Add criterion/i }));

      // Wait for criterion to be added
      await waitFor(() => {
        expect(screen.getByText('Test criterion')).toBeInTheDocument();
      });

      // Submit
      await user.click(
        screen.getByRole('button', { name: /Create work item/i }),
      );

      // Verify mutation was called
      await waitFor(
        () => {
          expect(mockMutateAsync).toHaveBeenCalledWith(
            expect.objectContaining({
              title: 'New Work Item',
              epicId: 'epic-1',
              priority: WorkItemPriority.Medium,
              body: '# Body\n\nTest body',
              acceptanceCriteria: ['Test criterion'],
            }),
          );
        },
        { timeout: 3000 },
      );

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalled();
      });
    });
  });

  describe('Edit Mode', () => {
    it('renders form with pre-filled data', async () => {
      vi.mocked(workItemHooks.useUpdateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="edit"
          planId="plan-1"
          initialData={mockWorkItem}
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Wait for form to be populated with initial data
      await waitFor(
        () => {
          const titleInput = screen.getByLabelText(
            /^Title/,
          ) as HTMLInputElement;
          expect(titleInput.value).toBe('Test Work Item');
        },
        { timeout: 2000 },
      );

      const epicSelect = screen.getByLabelText(/^Epic/) as HTMLSelectElement;
      expect(epicSelect.value).toBe('epic-1');

      const bodyTextarea = screen.getByLabelText(
        /^Body/,
      ) as HTMLTextAreaElement;
      expect(bodyTextarea.value).toBe('# Test Body\n\nThis is a test body');

      // Check for criteria count
      const criteriaHelp = document.querySelector('#criteria-help');
      expect(criteriaHelp?.textContent).toBe('2 criteria added');
    });

    it('shows status field in edit mode', () => {
      vi.mocked(workItemHooks.useUpdateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="edit"
          planId="plan-1"
          initialData={mockWorkItem}
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      expect(screen.getByLabelText(/^Status/)).toBeInTheDocument();
    });

    it('submits updated data', async () => {
      const user = userEvent.setup();
      const mockMutateAsync = vi.fn().mockResolvedValue({});
      vi.mocked(workItemHooks.useUpdateWorkItem).mockReturnValue(
        createMockMutation(mockMutateAsync),
      );

      const onSuccess = vi.fn();

      renderWithProviders(
        <WorkItemForm
          mode="edit"
          planId="plan-1"
          initialData={mockWorkItem}
          availableEpics={mockEpics}
          templateType="execution-plan"
          onSuccess={onSuccess}
        />,
      );

      // Wait for form to be populated with initial data
      const titleInput = screen.getByLabelText(/^Title/);
      await waitFor(() => {
        expect(titleInput).toHaveValue('Test Work Item');
      });

      // Update title
      await user.clear(titleInput);
      await user.type(titleInput, 'Updated Work Item');

      // Wait for title to update
      await waitFor(() => {
        expect(titleInput).toHaveValue('Updated Work Item');
      });

      // Submit
      await user.click(
        screen.getByRole('button', { name: /Update work item/i }),
      );

      // Verify mutation was called
      await waitFor(
        () => {
          expect(mockMutateAsync).toHaveBeenCalledWith(
            expect.objectContaining({
              title: 'Updated Work Item',
            }),
          );
        },
        { timeout: 3000 },
      );

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalled();
      });
    });
  });

  describe('Markdown Editor', () => {
    it('switches between Edit and Preview tabs', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Type some markdown
      const bodyTextarea = screen.getByLabelText(/^Body/);
      await user.type(bodyTextarea, '**Bold text**');

      // Switch to Preview
      await user.click(screen.getByRole('button', { name: /Preview tab/i }));

      // Preview should be visible (check for Markdown preview section)
      await waitFor(() => {
        expect(
          screen.getByRole('region', { name: /Markdown preview/i }),
        ).toBeInTheDocument();
      });

      // "No content to preview" should NOT be visible since we typed content
      expect(
        screen.queryByText('No content to preview'),
      ).not.toBeInTheDocument();

      // Switch back to Edit
      await user.click(screen.getByRole('button', { name: /Edit tab/i }));

      // Textarea should be in the document again (it was removed when switching to preview)
      await waitFor(() => {
        expect(screen.getByLabelText(/^Body/)).toBeInTheDocument();
      });

      // Verify the value is still there
      const newBodyTextarea = screen.getByLabelText(/^Body/);
      expect(newBodyTextarea).toHaveValue('**Bold text**');
    });
  });

  describe('Acceptance Criteria Editor', () => {
    it('adds acceptance criteria', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      const input = screen.getByPlaceholderText(/Enter acceptance criterion/);

      // Add first criterion
      await user.type(input, 'First criterion');
      await user.click(screen.getByRole('button', { name: /Add criterion/i }));

      await waitFor(() => {
        expect(screen.getByText('First criterion')).toBeInTheDocument();
      });

      // Look for the criteria help text by ID
      const criteriaHelp = document.querySelector('#criteria-help');
      expect(criteriaHelp?.textContent).toBe('1 criterion added');

      // Add second criterion
      await user.type(input, 'Second criterion');
      await user.click(screen.getByRole('button', { name: /Add criterion/i }));

      await waitFor(() => {
        expect(screen.getByText('Second criterion')).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(criteriaHelp?.textContent).toBe('2 criteria added');
      });
    });

    it('removes acceptance criteria', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useUpdateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="edit"
          planId="plan-1"
          initialData={mockWorkItem}
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Remove first criterion
      const removeButtons = screen.getAllByRole('button', {
        name: /Remove criterion/i,
      });
      const firstRemoveButton = removeButtons[0];
      if (!firstRemoveButton) throw new Error('Remove button not found');
      await user.click(firstRemoveButton);

      // First criterion should be removed
      expect(screen.queryByText('Criterion 1')).not.toBeInTheDocument();
      expect(screen.getByText('Criterion 2')).toBeInTheDocument();
      expect(screen.getByText('1 criterion added')).toBeInTheDocument();
    });
  });

  describe('Dirty Form Detection', () => {
    it('warns on cancel with unsaved changes', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      // Mock window.confirm
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      const onCancel = vi.fn();

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
          onCancel={onCancel}
        />,
      );

      // Make a change
      await user.type(screen.getByLabelText(/^Title/), 'Test');

      // Try to cancel
      await user.click(screen.getByRole('button', { name: /Cancel/i }));

      // Confirm dialog should be shown
      expect(confirmSpy).toHaveBeenCalledWith(
        'You have unsaved changes. Are you sure you want to cancel?',
      );

      // onCancel should not be called because confirm returned false
      expect(onCancel).not.toHaveBeenCalled();

      confirmSpy.mockRestore();
    });
  });

  describe('Template Metadata', () => {
    it('shows execution-plan metadata fields', () => {
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      expect(screen.getByText('Files')).toBeInTheDocument();
      expect(screen.getByLabelText(/^Test Cases/)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Additional Notes/)).toBeInTheDocument();
      expect(screen.getByLabelText(/^Architecture Notes/)).toBeInTheDocument();
    });

    it('hides metadata fields for generic template', () => {
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="generic"
        />,
      );

      expect(screen.queryByLabelText(/^Files/)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/^Test Cases/)).not.toBeInTheDocument();
    });

    it('adds and removes files in execution-plan template', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Add file
      await user.click(screen.getByRole('button', { name: /\+ Add File/i }));

      const fileInputs = screen.getAllByPlaceholderText('path/to/file.ts');
      expect(fileInputs).toHaveLength(1);

      // Type in file path
      const firstFileInput = fileInputs[0];
      if (!firstFileInput) throw new Error('File input not found');
      await user.type(firstFileInput, 'src/test.ts');

      // Add another file
      await user.click(screen.getByRole('button', { name: /\+ Add File/i }));

      expect(screen.getAllByPlaceholderText('path/to/file.ts')).toHaveLength(2);

      // Remove first file
      const removeButtons = screen.getAllByRole('button', {
        name: /Remove file/i,
      });
      const firstRemoveButton = removeButtons[0];
      if (!firstRemoveButton) throw new Error('Remove button not found');
      await user.click(firstRemoveButton);

      expect(screen.getAllByPlaceholderText('path/to/file.ts')).toHaveLength(1);
    });
  });

  describe('Mobile Responsive', () => {
    it('renders form actions in column layout on mobile', () => {
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
          onCancel={vi.fn()}
        />,
      );

      const submitButton = screen.getByRole('button', {
        name: /Create work item/i,
      });
      const actionsContainer = submitButton.parentElement;
      expect(actionsContainer).not.toBeNull();
      if (actionsContainer) {
        expect(actionsContainer).toHaveClass('flex-col-reverse', 'sm:flex-row');
      }
    });
  });

  describe('Character Count', () => {
    it('displays character count for title', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      // Look for the specific title count element by ID
      const titleCount = document.querySelector('#title-count');
      expect(titleCount).toBeInTheDocument();
      expect(titleCount?.textContent).toContain('0 / 200 characters');

      await user.type(screen.getByLabelText(/^Title/), 'Test');

      await waitFor(() => {
        expect(titleCount?.textContent).toContain('4 / 200 characters');
      });
    });

    it('displays character count for body', async () => {
      const user = userEvent.setup();
      vi.mocked(workItemHooks.useCreateWorkItem).mockReturnValue(
        createMockMutation(),
      );

      renderWithProviders(
        <WorkItemForm
          mode="create"
          planId="plan-1"
          availableEpics={mockEpics}
          templateType="execution-plan"
        />,
      );

      await user.type(screen.getByLabelText(/^Body/), 'Test body');

      expect(screen.getByText('9 characters')).toBeInTheDocument();
    });
  });
});
