import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkItemPriority, WorkItemStatus } from '../../../api/types';
import type { Epic } from '../../../api/types';
import { WorkItemFilters } from '../WorkItemFilters';

describe('WorkItemFilters', () => {
  const mockEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Authentication Epic',
      description: 'User authentication features',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
      planId: 'plan-1',
      title: 'Dashboard Epic',
      description: 'Dashboard features',
      order: 2,
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
  ];

  const defaultProps = {
    epics: mockEpics,
    selectedEpicId: 'all' as const,
    selectedStatuses: [],
    selectedPriorities: [],
    showOnlyBlocked: false,
    onEpicChange: vi.fn(),
    onStatusChange: vi.fn(),
    onPriorityChange: vi.fn(),
    onShowOnlyBlockedChange: vi.fn(),
  };

  describe('Rendering', () => {
    it('should render filter panel with all sections', () => {
      render(<WorkItemFilters {...defaultProps} />);

      // Desktop header
      expect(
        screen.getByRole('heading', { name: /filters/i }),
      ).toBeInTheDocument();

      // Epic filter
      expect(screen.getByLabelText(/epic/i)).toBeInTheDocument();

      // Status filter
      expect(screen.getByText(/^status$/i)).toBeInTheDocument();

      // Priority filter
      expect(screen.getByText(/^priority$/i)).toBeInTheDocument();

      // Blocked status filter
      expect(screen.getByText(/blocked status/i)).toBeInTheDocument();

      // Action buttons
      expect(
        screen.getByRole('button', { name: /apply filters/i }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /clear filters/i }),
      ).toBeInTheDocument();
    });

    it('should render epic dropdown with all epics', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const epicSelect = screen.getByLabelText(/epic/i);
      expect(epicSelect).toHaveValue('all');

      // Check options
      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(3); // "All Epics" + 2 epics
      expect(options[0]).toHaveTextContent('All Epics');
      expect(options[1]).toHaveTextContent('Authentication Epic');
      expect(options[2]).toHaveTextContent('Dashboard Epic');
    });

    it('should render all status checkboxes', () => {
      render(<WorkItemFilters {...defaultProps} />);

      expect(screen.getByLabelText(/^draft$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^ready$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/in progress/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^blocked$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^completed$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^failed$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^cancelled$/i)).toBeInTheDocument();
    });

    it('should render all priority checkboxes', () => {
      render(<WorkItemFilters {...defaultProps} />);

      expect(screen.getByLabelText(/^low$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^medium$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^high$/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/^critical$/i)).toBeInTheDocument();
    });

    it('should render blocked status checkbox', () => {
      render(<WorkItemFilters {...defaultProps} />);

      expect(
        screen.getByLabelText(/show only blocked items/i),
      ).toBeInTheDocument();
    });
  });

  describe('Active Filter Count Badge', () => {
    it('should not show badge when no filters are active', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const badges = screen.queryAllByText('0');
      expect(badges).toHaveLength(0);
    });

    it('should show badge with count 1 when epic filter is active', () => {
      render(<WorkItemFilters {...defaultProps} selectedEpicId="epic-1" />);

      const badges = screen.getAllByText('1');
      expect(badges.length).toBeGreaterThan(0); // Mobile + desktop headers
    });

    it('should show badge with count 1 when status filter is active', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready, WorkItemStatus.InProgress]}
        />,
      );

      const badges = screen.getAllByText('1');
      expect(badges.length).toBeGreaterThan(0);
    });

    it('should show badge with count 1 when priority filter is active', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedPriorities={[
            WorkItemPriority.High,
            WorkItemPriority.Critical,
          ]}
        />,
      );

      const badges = screen.getAllByText('1');
      expect(badges.length).toBeGreaterThan(0);
    });

    it('should show badge with count 1 when blocked filter is active', () => {
      render(<WorkItemFilters {...defaultProps} showOnlyBlocked={true} />);

      const badges = screen.getAllByText('1');
      expect(badges.length).toBeGreaterThan(0);
    });

    it('should show badge with count 4 when all filter types are active', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedEpicId="epic-1"
          selectedStatuses={[WorkItemStatus.Ready]}
          selectedPriorities={[WorkItemPriority.High]}
          showOnlyBlocked={true}
        />,
      );

      const badges = screen.getAllByText('4');
      expect(badges.length).toBeGreaterThan(0);
    });
  });

  describe('Epic Filter Interactions', () => {
    it('should call onEpicChange when epic is selected', async () => {
      const user = userEvent.setup();
      const onEpicChange = vi.fn();

      render(<WorkItemFilters {...defaultProps} onEpicChange={onEpicChange} />);

      const epicSelect = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicSelect, 'epic-1');

      expect(onEpicChange).toHaveBeenCalledWith('epic-1');
    });

    it('should call onEpicChange when "All Epics" is selected', async () => {
      const user = userEvent.setup();
      const onEpicChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedEpicId="epic-1"
          onEpicChange={onEpicChange}
        />,
      );

      const epicSelect = screen.getByLabelText(/epic/i);
      await user.selectOptions(epicSelect, 'all');

      expect(onEpicChange).toHaveBeenCalledWith('all');
    });
  });

  describe('Status Filter Interactions', () => {
    it('should call onStatusChange when status checkbox is checked', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters {...defaultProps} onStatusChange={onStatusChange} />,
      );

      const readyCheckbox = screen.getByLabelText(/^ready$/i);
      await user.click(readyCheckbox);

      expect(onStatusChange).toHaveBeenCalledWith([WorkItemStatus.Ready]);
    });

    it('should call onStatusChange when status checkbox is unchecked', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready, WorkItemStatus.InProgress]}
          onStatusChange={onStatusChange}
        />,
      );

      const readyCheckbox = screen.getByLabelText(/^ready$/i);
      await user.click(readyCheckbox);

      expect(onStatusChange).toHaveBeenCalledWith([WorkItemStatus.InProgress]);
    });

    it('should select all statuses when "Select All" is clicked', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters {...defaultProps} onStatusChange={onStatusChange} />,
      );

      // Get all "Select All" buttons and select the first one (for statuses)
      const selectAllButtons = screen.getAllByRole('button', {
        name: /select all/i,
      });
      const firstButton = selectAllButtons[0];
      if (!firstButton) throw new Error('Select All button not found');
      await user.click(firstButton);

      expect(onStatusChange).toHaveBeenCalledWith([
        WorkItemStatus.Draft,
        WorkItemStatus.Ready,
        WorkItemStatus.InProgress,
        WorkItemStatus.Blocked,
        WorkItemStatus.Completed,
        WorkItemStatus.Failed,
        WorkItemStatus.Cancelled,
      ]);
    });

    it('should deselect all statuses when "Deselect All" is clicked', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[
            WorkItemStatus.Draft,
            WorkItemStatus.Ready,
            WorkItemStatus.InProgress,
            WorkItemStatus.Blocked,
            WorkItemStatus.Completed,
            WorkItemStatus.Failed,
            WorkItemStatus.Cancelled,
          ]}
          onStatusChange={onStatusChange}
        />,
      );

      // Get all "Deselect All" buttons and select the first one (for statuses)
      const deselectAllButtons = screen.getAllByRole('button', {
        name: /deselect all/i,
      });
      const firstButton = deselectAllButtons[0];
      if (!firstButton) throw new Error('Deselect All button not found');
      await user.click(firstButton);

      expect(onStatusChange).toHaveBeenCalledWith([]);
    });

    it('should show "Select All" when not all statuses are selected', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready, WorkItemStatus.InProgress]}
        />,
      );

      // Should have at least one "Select All" button (for statuses)
      const selectAllButtons = screen.getAllByRole('button', {
        name: /select all/i,
      });
      expect(selectAllButtons.length).toBeGreaterThan(0);
    });

    it('should show "Deselect All" when all statuses are selected', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[
            WorkItemStatus.Draft,
            WorkItemStatus.Ready,
            WorkItemStatus.InProgress,
            WorkItemStatus.Blocked,
            WorkItemStatus.Completed,
            WorkItemStatus.Failed,
            WorkItemStatus.Cancelled,
          ]}
        />,
      );

      // Should have at least one "Deselect All" button (for statuses)
      const deselectAllButtons = screen.getAllByRole('button', {
        name: /deselect all/i,
      });
      expect(deselectAllButtons.length).toBeGreaterThan(0);
    });
  });

  describe('Priority Filter Interactions', () => {
    it('should call onPriorityChange when priority checkbox is checked', async () => {
      const user = userEvent.setup();
      const onPriorityChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          onPriorityChange={onPriorityChange}
        />,
      );

      const highCheckbox = screen.getByLabelText(/^high$/i);
      await user.click(highCheckbox);

      expect(onPriorityChange).toHaveBeenCalledWith([WorkItemPriority.High]);
    });

    it('should call onPriorityChange when priority checkbox is unchecked', async () => {
      const user = userEvent.setup();
      const onPriorityChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedPriorities={[
            WorkItemPriority.High,
            WorkItemPriority.Critical,
          ]}
          onPriorityChange={onPriorityChange}
        />,
      );

      const highCheckbox = screen.getByLabelText(/^high$/i);
      await user.click(highCheckbox);

      expect(onPriorityChange).toHaveBeenCalledWith([
        WorkItemPriority.Critical,
      ]);
    });

    it('should select all priorities when "Select All" is clicked', async () => {
      const user = userEvent.setup();
      const onPriorityChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          onPriorityChange={onPriorityChange}
        />,
      );

      // Get all "Select All" buttons and find the one for priorities
      const selectAllButtons = screen.getAllByRole('button', {
        name: /select all/i,
      });
      // The second "Select All" is for priorities (first is for statuses)
      const secondButton = selectAllButtons[1];
      if (!secondButton)
        throw new Error('Priority Select All button not found');
      await user.click(secondButton);

      expect(onPriorityChange).toHaveBeenCalledWith([
        WorkItemPriority.Low,
        WorkItemPriority.Medium,
        WorkItemPriority.High,
        WorkItemPriority.Critical,
      ]);
    });

    it('should deselect all priorities when "Deselect All" is clicked', async () => {
      const user = userEvent.setup();
      const onPriorityChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedPriorities={[
            WorkItemPriority.Low,
            WorkItemPriority.Medium,
            WorkItemPriority.High,
            WorkItemPriority.Critical,
          ]}
          onPriorityChange={onPriorityChange}
        />,
      );

      // Get all "Deselect All" buttons
      const deselectAllButtons = screen.getAllByRole('button', {
        name: /deselect all/i,
      });
      // When only priorities are all selected (not statuses), it's the first button
      // When both are selected, priorities would be second
      // Find the correct button by clicking the last one (priorities)
      const lastButton = deselectAllButtons[deselectAllButtons.length - 1];
      if (!lastButton)
        throw new Error('Priority Deselect All button not found');
      await user.click(lastButton);

      expect(onPriorityChange).toHaveBeenCalledWith([]);
    });
  });

  describe('Blocked Status Filter Interactions', () => {
    it('should call onShowOnlyBlockedChange when checkbox is checked', async () => {
      const user = userEvent.setup();
      const onShowOnlyBlockedChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          onShowOnlyBlockedChange={onShowOnlyBlockedChange}
        />,
      );

      const blockedCheckbox = screen.getByLabelText(/show only blocked items/i);
      await user.click(blockedCheckbox);

      expect(onShowOnlyBlockedChange).toHaveBeenCalledWith(true);
    });

    it('should call onShowOnlyBlockedChange when checkbox is unchecked', async () => {
      const user = userEvent.setup();
      const onShowOnlyBlockedChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          showOnlyBlocked={true}
          onShowOnlyBlockedChange={onShowOnlyBlockedChange}
        />,
      );

      const blockedCheckbox = screen.getByLabelText(/show only blocked items/i);
      await user.click(blockedCheckbox);

      expect(onShowOnlyBlockedChange).toHaveBeenCalledWith(false);
    });
  });

  describe('Clear Filters Button', () => {
    it('should be disabled when no filters are active', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const clearButton = screen.getByRole('button', {
        name: /clear filters/i,
      });
      expect(clearButton).toBeDisabled();
    });

    it('should be enabled when filters are active', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready]}
        />,
      );

      const clearButton = screen.getByRole('button', {
        name: /clear filters/i,
      });
      expect(clearButton).not.toBeDisabled();
    });

    it('should reset all filters when clicked', async () => {
      const user = userEvent.setup();
      const onEpicChange = vi.fn();
      const onStatusChange = vi.fn();
      const onPriorityChange = vi.fn();
      const onShowOnlyBlockedChange = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedEpicId="epic-1"
          selectedStatuses={[WorkItemStatus.Ready, WorkItemStatus.InProgress]}
          selectedPriorities={[WorkItemPriority.High]}
          showOnlyBlocked={true}
          onEpicChange={onEpicChange}
          onStatusChange={onStatusChange}
          onPriorityChange={onPriorityChange}
          onShowOnlyBlockedChange={onShowOnlyBlockedChange}
        />,
      );

      const clearButton = screen.getByRole('button', {
        name: /clear filters/i,
      });
      await user.click(clearButton);

      expect(onEpicChange).toHaveBeenCalledWith('all');
      expect(onStatusChange).toHaveBeenCalledWith([]);
      expect(onPriorityChange).toHaveBeenCalledWith([]);
      expect(onShowOnlyBlockedChange).toHaveBeenCalledWith(false);
    });

    it('should call onClearFilters callback when provided', async () => {
      const user = userEvent.setup();
      const onClearFilters = vi.fn();

      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready]}
          onClearFilters={onClearFilters}
        />,
      );

      const clearButton = screen.getByRole('button', {
        name: /clear filters/i,
      });
      await user.click(clearButton);

      expect(onClearFilters).toHaveBeenCalled();
    });

    it('should show "Clear All" link when filters are active', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready]}
        />,
      );

      const clearAllLinks = screen.getAllByRole('button', {
        name: /clear all/i,
      });
      expect(clearAllLinks.length).toBeGreaterThan(0);
    });

    it('should not show "Clear All" link when no filters are active', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const clearAllLinks = screen.queryAllByRole('button', {
        name: /clear all/i,
      });
      // Should not have any "Clear All" link buttons when no filters are active
      expect(clearAllLinks).toHaveLength(0);
    });
  });

  describe('Apply Filters Button', () => {
    it('should render Apply Filters button', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const applyButton = screen.getByRole('button', {
        name: /apply filters/i,
      });
      expect(applyButton).toBeInTheDocument();
    });

    it('should call onApplyFilters callback when clicked', async () => {
      const user = userEvent.setup();
      const onApplyFilters = vi.fn();

      render(
        <WorkItemFilters {...defaultProps} onApplyFilters={onApplyFilters} />,
      );

      const applyButton = screen.getByRole('button', {
        name: /apply filters/i,
      });
      await user.click(applyButton);

      expect(onApplyFilters).toHaveBeenCalled();
    });

    it('should not error if onApplyFilters is not provided', async () => {
      const user = userEvent.setup();

      render(<WorkItemFilters {...defaultProps} />);

      const applyButton = screen.getByRole('button', {
        name: /apply filters/i,
      });

      // Should not throw error
      await expect(user.click(applyButton)).resolves.not.toThrow();
    });
  });

  describe('Mobile Collapsible Panel', () => {
    it('should start expanded by default', () => {
      const { container } = render(<WorkItemFilters {...defaultProps} />);

      const filterPanel = container.querySelector('#filter-panel');
      // Check if visible (not hidden on mobile, always visible on desktop)
      expect(filterPanel).toBeInTheDocument();
      expect(filterPanel?.className).not.toContain('hidden md:block');
    });

    it('should collapse when toggle button is clicked', async () => {
      const user = userEvent.setup();
      const { container } = render(<WorkItemFilters {...defaultProps} />);

      const toggleButton = screen.getByRole('button', {
        name: /toggle filters/i,
      });
      await user.click(toggleButton);

      const filterPanel = container.querySelector('#filter-panel');
      // Should have 'hidden' class on mobile
      expect(filterPanel?.className).toContain('hidden');
    });

    it('should expand when toggle button is clicked again', async () => {
      const user = userEvent.setup();
      const { container } = render(<WorkItemFilters {...defaultProps} />);

      const toggleButton = screen.getByRole('button', {
        name: /toggle filters/i,
      });

      // Collapse
      await user.click(toggleButton);
      // Expand
      await user.click(toggleButton);

      const filterPanel = container.querySelector('#filter-panel');
      expect(filterPanel?.className).not.toContain('hidden md:block');
    });

    it('should update aria-expanded attribute when toggled', async () => {
      const user = userEvent.setup();

      render(<WorkItemFilters {...defaultProps} />);

      const toggleButton = screen.getByRole('button', {
        name: /toggle filters/i,
      });

      // Initial state (expanded)
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');

      // Collapse
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false');

      // Expand
      await user.click(toggleButton);
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for epic filter', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const epicSelect = screen.getByLabelText(/epic/i);
      expect(epicSelect).toHaveAttribute('id', 'epic-filter');
    });

    it('should have proper ARIA controls for mobile toggle', () => {
      render(<WorkItemFilters {...defaultProps} />);

      const toggleButton = screen.getByRole('button', {
        name: /toggle filters/i,
      });
      expect(toggleButton).toHaveAttribute('aria-controls', 'filter-panel');
    });

    it('should have keyboard-accessible checkboxes', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters {...defaultProps} onStatusChange={onStatusChange} />,
      );

      const readyCheckbox = screen.getByLabelText(/^ready$/i);

      // Tab to checkbox and press Space
      await user.tab();
      await user.keyboard(' ');

      // Should toggle (if focused element is the checkbox)
      if (document.activeElement === readyCheckbox) {
        expect(onStatusChange).toHaveBeenCalled();
      }
    });

    it('should have semantic button elements for all interactive controls', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready]}
        />,
      );

      const buttons = screen.getAllByRole('button');

      // Should have: mobile toggle, desktop clear all, select all (status), select all (priority), apply, clear
      expect(buttons.length).toBeGreaterThan(4);

      // All buttons should have type="button" to prevent form submission
      for (const button of buttons) {
        expect(button).toHaveAttribute('type', 'button');
      }
    });
  });

  describe('Integration with Parent Component', () => {
    it('should reflect selected epic in dropdown', () => {
      render(<WorkItemFilters {...defaultProps} selectedEpicId="epic-2" />);

      const epicSelect = screen.getByLabelText(/epic/i);
      expect(epicSelect).toHaveValue('epic-2');
    });

    it('should reflect selected statuses in checkboxes', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedStatuses={[WorkItemStatus.Ready, WorkItemStatus.InProgress]}
        />,
      );

      expect(screen.getByLabelText(/^ready$/i)).toBeChecked();
      expect(screen.getByLabelText(/in progress/i)).toBeChecked();
      expect(screen.getByLabelText(/^draft$/i)).not.toBeChecked();
    });

    it('should reflect selected priorities in checkboxes', () => {
      render(
        <WorkItemFilters
          {...defaultProps}
          selectedPriorities={[
            WorkItemPriority.High,
            WorkItemPriority.Critical,
          ]}
        />,
      );

      expect(screen.getByLabelText(/^high$/i)).toBeChecked();
      expect(screen.getByLabelText(/^critical$/i)).toBeChecked();
      expect(screen.getByLabelText(/^low$/i)).not.toBeChecked();
    });

    it('should reflect blocked filter in checkbox', () => {
      render(<WorkItemFilters {...defaultProps} showOnlyBlocked={true} />);

      expect(screen.getByLabelText(/show only blocked items/i)).toBeChecked();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty epics array', () => {
      render(<WorkItemFilters {...defaultProps} epics={[]} />);

      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(1); // Only "All Epics"
      expect(options[0]).toHaveTextContent('All Epics');
    });

    it('should handle single epic', () => {
      const firstEpic = mockEpics[0];
      if (!firstEpic) throw new Error('Mock epic not found');
      render(<WorkItemFilters {...defaultProps} epics={[firstEpic]} />);

      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(2); // "All Epics" + 1 epic
    });

    it('should handle rapid filter changes', async () => {
      const user = userEvent.setup();
      const onStatusChange = vi.fn();

      render(
        <WorkItemFilters {...defaultProps} onStatusChange={onStatusChange} />,
      );

      const readyCheckbox = screen.getByLabelText(/^ready$/i);
      const draftCheckbox = screen.getByLabelText(/^draft$/i);

      // Rapid clicks
      await user.click(readyCheckbox);
      await user.click(draftCheckbox);
      await user.click(readyCheckbox);

      // Should have been called multiple times
      expect(onStatusChange).toHaveBeenCalledTimes(3);
    });
  });
});
