import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Epic, WorkItem } from '../../../api/types';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import { WorkItemDetail } from '../WorkItemDetail';

// Mock the hooks
vi.mock('../../../api/hooks/useWorkItems', () => ({
  useCreateWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
  useUpdateWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
    variables: undefined,
  }),
  useStartWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
  useDeleteWorkItem: () => ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
}));

// Mock toast
vi.mock('../../../lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockWorkItem: WorkItem = {
  id: 'wi-1',
  planId: 'plan-1',
  epicId: 'epic-1',
  title: 'Implement user authentication',
  status: WorkItemStatus.Ready,
  priority: WorkItemPriority.High,
  body: '## Overview\n\nImplement JWT-based authentication.\n\n```typescript\nconst token = jwt.sign({ userId }, secret);\n```',
  acceptanceCriteria: [
    'User can log in with email and password',
    'JWT token is stored securely',
    'Token expires after 24 hours',
  ],
  metadata: {
    estimatedHours: 8,
    assignee: 'john.doe',
  },
  createdAt: new Date('2026-02-01T10:00:00Z'),
  updatedAt: new Date('2026-02-09T15:30:00Z'),
};

const mockEpic: Epic = {
  id: 'epic-1',
  planId: 'plan-1',
  title: 'Authentication System',
  description: 'Build complete authentication system',
  order: 1,
  createdAt: new Date('2026-02-01T09:00:00Z'),
  updatedAt: new Date('2026-02-01T09:00:00Z'),
};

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

describe('WorkItemDetail', () => {
  describe('Rendering', () => {
    it('should render work item title and badges', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          epic={mockEpic}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(
        screen.getByText('Implement user authentication'),
      ).toBeInTheDocument();
      expect(screen.getByText('Ready')).toBeInTheDocument();
      expect(screen.getByText('High')).toBeInTheDocument();
      expect(screen.getByText('Authentication System')).toBeInTheDocument();
    });

    it('should render markdown body with proper sections', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByText('Description')).toBeInTheDocument();
      // Markdown should be rendered (heading)
      expect(screen.getByText(/Overview/i)).toBeInTheDocument();
    });

    it('should render acceptance criteria as checkboxes', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByText('Acceptance Criteria')).toBeInTheDocument();
      expect(
        screen.getByText('User can log in with email and password'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('JWT token is stored securely'),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Token expires after 24 hours'),
      ).toBeInTheDocument();

      // Check that checkboxes are present and disabled
      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes).toHaveLength(3);
      for (const checkbox of checkboxes) {
        expect(checkbox).toBeDisabled();
      }
    });

    it('should render metadata section when metadata is present', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByText('Metadata')).toBeInTheDocument();
      expect(screen.getByText('estimatedHours')).toBeInTheDocument();
      expect(screen.getByText('8')).toBeInTheDocument();
      expect(screen.getByText('assignee')).toBeInTheDocument();
      expect(screen.getByText('john.doe')).toBeInTheDocument();
    });

    it('should not render metadata section when metadata is empty', () => {
      const workItemWithoutMetadata = { ...mockWorkItem, metadata: {} };

      renderWithClient(
        <WorkItemDetail
          workItem={workItemWithoutMetadata}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.queryByText('Metadata')).not.toBeInTheDocument();
    });

    it('should render timestamps', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByText('Details')).toBeInTheDocument();
      expect(screen.getByText('Created')).toBeInTheDocument();
      expect(screen.getByText('Last Updated')).toBeInTheDocument();
      expect(screen.getByText(/Feb 1, 2026/i)).toBeInTheDocument();
      expect(screen.getByText(/Feb 9, 2026/i)).toBeInTheDocument();
    });
  });

  describe('XSS Prevention', () => {
    it('should strip dangerous script tags from markdown', () => {
      const xssWorkItem: WorkItem = {
        ...mockWorkItem,
        body: '# Hello\n\n<script>alert("XSS")</script>\n\nSafe content',
      };

      renderWithClient(
        <WorkItemDetail
          workItem={xssWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Script tag should not be present
      expect(screen.queryByText(/alert/)).not.toBeInTheDocument();
      // Safe content should be present
      expect(screen.getByText(/Safe content/)).toBeInTheDocument();
    });

    it('should strip iframe tags from markdown', () => {
      const xssWorkItem: WorkItem = {
        ...mockWorkItem,
        body: '<iframe src="http://evil.com"></iframe>',
      };

      renderWithClient(
        <WorkItemDetail
          workItem={xssWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Iframe should not be present
      const iframes = document.querySelectorAll('iframe');
      expect(iframes).toHaveLength(0);
    });

    it('should strip object and embed tags from markdown', () => {
      const xssWorkItem: WorkItem = {
        ...mockWorkItem,
        body: '<object data="malicious.swf"></object><embed src="malicious.swf">',
      };

      renderWithClient(
        <WorkItemDetail
          workItem={xssWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Object and embed tags should not be present
      const objects = document.querySelectorAll('object');
      const embeds = document.querySelectorAll('embed');
      expect(objects).toHaveLength(0);
      expect(embeds).toHaveLength(0);
    });

    it('should sanitize img tags with onerror attribute', () => {
      const xssWorkItem: WorkItem = {
        ...mockWorkItem,
        body: '<img src="x" onerror="alert(\'XSS\')">',
      };

      renderWithClient(
        <WorkItemDetail
          workItem={xssWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // onerror attribute should be stripped
      const imgs = document.querySelectorAll('img');
      for (const img of imgs) {
        expect(img.getAttribute('onerror')).toBeNull();
      }
    });
  });

  describe('Action Buttons', () => {
    it('should show Mark Ready button when status is not ready', async () => {
      const user = userEvent.setup();
      const inProgressWorkItem = {
        ...mockWorkItem,
        status: WorkItemStatus.InProgress,
      };

      renderWithClient(
        <WorkItemDetail
          workItem={inProgressWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const markReadyButton = screen.getByRole('button', {
        name: /mark ready/i,
      });
      expect(markReadyButton).toBeInTheDocument();
      expect(markReadyButton).toBeEnabled();

      await user.click(markReadyButton);
    });

    it('should show Start button when status is ready', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const startButton = screen.getByRole('button', { name: /start work/i });
      expect(startButton).toBeInTheDocument();
      // Start button should be disabled (Task integration not yet implemented)
      expect(startButton).toBeDisabled();
    });

    it('should show tooltip on Start button hover', async () => {
      const user = userEvent.setup();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const startButton = screen.getByRole('button', { name: /start work/i });

      // Hover over button to show tooltip
      await user.hover(startButton);

      // Tooltip should explain Task integration is coming soon
      expect(
        screen.getByText(/task integration coming soon/i),
      ).toBeInTheDocument();
    });

    it('should show Cancel button when status is in_progress', () => {
      const inProgressWorkItem = {
        ...mockWorkItem,
        status: WorkItemStatus.InProgress,
      };

      renderWithClient(
        <WorkItemDetail
          workItem={inProgressWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      expect(cancelButton).toBeInTheDocument();
      expect(cancelButton).toBeEnabled();
    });

    it('should show Cancel button when status is blocked', () => {
      const blockedWorkItem = {
        ...mockWorkItem,
        status: WorkItemStatus.Blocked,
      };

      renderWithClient(
        <WorkItemDetail
          workItem={blockedWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      expect(cancelButton).toBeInTheDocument();
    });

    it('should show Edit and Delete buttons', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /delete/i }),
      ).toBeInTheDocument();
    });

    it('should switch to edit mode when Edit button is clicked', async () => {
      const user = userEvent.setup();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const editButton = screen.getByRole('button', { name: /edit/i });
      await user.click(editButton);

      // Edit form should be visible
      await waitFor(() => {
        expect(screen.getByText('Edit Work Item')).toBeInTheDocument();
      });
    });

    it('should show delete confirmation modal when Delete button is clicked', async () => {
      const user = userEvent.setup();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const deleteButton = screen.getByRole('button', { name: /^delete$/i });
      await user.click(deleteButton);

      // Confirmation modal should appear
      await waitFor(() => {
        expect(screen.getByText('Delete Work Item')).toBeInTheDocument();
        expect(
          screen.getByText(/are you sure you want to delete/i),
        ).toBeInTheDocument();
      });
    });

    it('should close delete confirmation modal when Cancel is clicked', async () => {
      const user = userEvent.setup();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Open delete confirmation
      const deleteButton = screen.getByRole('button', { name: /^delete$/i });
      await user.click(deleteButton);

      await waitFor(() => {
        expect(screen.getByText('Delete Work Item')).toBeInTheDocument();
      });

      // Click Cancel in confirmation modal
      const cancelButton = screen.getByRole('button', {
        name: /cancel deletion/i,
      });
      await user.click(cancelButton);

      // Confirmation modal should close
      await waitFor(() => {
        expect(screen.queryByText('Delete Work Item')).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should close modal when close button is clicked', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={onClose}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const closeButton = screen.getByRole('button', { name: /close modal/i });
      await user.click(closeButton);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('should close modal when Escape key is pressed', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={onClose}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      await user.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalled();
    });

    it('should have proper ARIA labels for interactive elements', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(
        screen.getByRole('button', { name: /close modal/i }),
      ).toHaveAttribute('aria-label');
    });

    it('should focus close button on modal open', async () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      const closeButton = screen.getByRole('button', { name: /close modal/i });

      // Wait for focus to settle (HeadlessUI uses requestAnimationFrame)
      await waitFor(() => {
        expect(document.activeElement).toBe(closeButton);
      });
    });
  });

  describe('Mobile Responsive', () => {
    it('should render with full screen layout on mobile', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Check for responsive classes (max-w-4xl, md:max-h-[90vh])
      const dialogPanel = screen
        .getByRole('dialog')
        .querySelector('[class*="max-w"]');
      expect(dialogPanel).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should not render when workItem is null', () => {
      const { container } = renderWithClient(
        <WorkItemDetail
          workItem={null}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(container.firstChild).toBeNull();
    });

    it('should not render when isOpen is false', () => {
      renderWithClient(
        <WorkItemDetail
          workItem={mockWorkItem}
          isOpen={false}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      // Dialog should not be visible
      expect(
        screen.queryByText('Implement user authentication'),
      ).not.toBeInTheDocument();
    });

    it('should render work item without epic', () => {
      const { epicId, ...workItemWithoutEpic } = mockWorkItem;

      renderWithClient(
        <WorkItemDetail
          workItem={workItemWithoutEpic as WorkItem}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(
        screen.getByText('Implement user authentication'),
      ).toBeInTheDocument();
      // Epic badge should not be present
      expect(
        screen.queryByText('Authentication System'),
      ).not.toBeInTheDocument();
    });

    it('should render work item without acceptance criteria', () => {
      const workItemWithoutCriteria = {
        ...mockWorkItem,
        acceptanceCriteria: [],
      };

      renderWithClient(
        <WorkItemDetail
          workItem={workItemWithoutCriteria}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.queryByText('Acceptance Criteria')).not.toBeInTheDocument();
    });

    it('should handle complex metadata values', () => {
      const workItemWithComplexMetadata = {
        ...mockWorkItem,
        metadata: {
          tags: ['frontend', 'security'],
          config: { timeout: 5000, retry: 3 },
        },
      };

      renderWithClient(
        <WorkItemDetail
          workItem={workItemWithComplexMetadata}
          isOpen={true}
          onClose={vi.fn()}
          planId="plan-1"
          availableEpics={[]}
        />,
      );

      expect(screen.getByText('Metadata')).toBeInTheDocument();
      expect(screen.getByText('tags')).toBeInTheDocument();
      // Complex objects should be JSON.stringify'd
      expect(screen.getByText(/"frontend"/)).toBeInTheDocument();
    });
  });
});
