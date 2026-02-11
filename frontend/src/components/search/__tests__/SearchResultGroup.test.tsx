import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SearchResult } from '../../../api/types/search';
import { renderWithProviders } from '../../../test/utils';
import { SearchResultGroup } from '../SearchResultGroup';

describe('SearchResultGroup', () => {
  const mockOnResultClick = vi.fn();

  const planResults: SearchResult[] = [
    {
      id: 'plan-1',
      type: 'plan',
      title: 'Authentication Plan',
      description: 'Complete authentication system implementation',
    },
  ];

  const epicResults: SearchResult[] = [
    {
      id: 'epic-1',
      type: 'epic',
      title: 'Auth Epic',
      description: 'Epic for authentication features',
      planId: 'plan-1',
      planName: 'Authentication Plan',
    },
  ];

  const workItemResults: SearchResult[] = [
    {
      id: 'work-1',
      type: 'work_item',
      title: 'Implement auth API',
      description: 'REST API endpoints for authentication',
      planId: 'plan-1',
      planName: 'Authentication Plan',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders group title with count', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(screen.getByText('Plans (1)')).toBeInTheDocument();
    });

    it('renders all results', () => {
      const multipleResults: SearchResult[] = [
        ...planResults,
        {
          id: 'plan-2',
          type: 'plan',
          title: 'Another Plan',
          description: 'Second plan',
        },
      ];

      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={multipleResults}
          query="plan"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(screen.getByText('Plans (2)')).toBeInTheDocument();
      // Use text matcher function to handle highlighted text
      expect(
        screen.getByText((content, element) => {
          return (
            element?.textContent === 'Authentication Plan' ||
            content === 'Authentication Plan'
          );
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByText((content, element) => {
          return (
            element?.textContent === 'Another Plan' ||
            content === 'Another Plan'
          );
        }),
      ).toBeInTheDocument();
    });
  });

  describe('Plan Results', () => {
    it('shows Plan badge', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const badge = screen.getByText('Plan');
      expect(badge).toHaveClass('bg-primary-100', 'text-primary-700');
    });

    it('shows plan icon', () => {
      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('does not show "in [plan]" text for plans', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(
        screen.queryByText(/in authentication plan/i),
      ).not.toBeInTheDocument();
    });

    it('calls onResultClick with correct params when clicked', async () => {
      const user = userEvent.setup();

      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      // Find button by contained text (use container query for highlighted text)
      const buttons = container.querySelectorAll('button');
      const resultButton = Array.from(buttons).find((btn) =>
        btn.textContent?.includes('Authentication Plan'),
      );

      expect(resultButton).toBeDefined();
      if (resultButton) await user.click(resultButton);

      expect(mockOnResultClick).toHaveBeenCalledWith(
        'plan',
        'plan-1',
        'plan-1',
      );
    });
  });

  describe('Epic Results', () => {
    it('shows Epic badge', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Epics"
          results={epicResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const badges = screen.getAllByText('Epic');
      // Get the badge (not the heading)
      const badge = badges.find((el) => el.tagName === 'SPAN');
      expect(badge).toHaveClass('bg-accent-100', 'text-accent-700');
    });

    it('shows plan name context', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Epics"
          results={epicResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(screen.getByText('in Authentication Plan')).toBeInTheDocument();
    });

    it('calls onResultClick with correct params when clicked', async () => {
      const user = userEvent.setup();

      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Epics"
          results={epicResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const buttons = container.querySelectorAll('button');
      const resultButton = Array.from(buttons).find((btn) =>
        btn.textContent?.includes('Auth Epic'),
      );

      expect(resultButton).toBeDefined();
      if (resultButton) await user.click(resultButton);

      expect(mockOnResultClick).toHaveBeenCalledWith(
        'epic',
        'plan-1',
        'epic-1',
      );
    });
  });

  describe('Work Item Results', () => {
    it('shows Work Item badge', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Work Items"
          results={workItemResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const badge = screen.getByText('Work Item');
      expect(badge).toHaveClass('bg-gray-100', 'text-gray-700');
    });

    it('shows plan name context', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Work Items"
          results={workItemResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(screen.getByText('in Authentication Plan')).toBeInTheDocument();
    });

    it('calls onResultClick with correct params when clicked', async () => {
      const user = userEvent.setup();

      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Work Items"
          results={workItemResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const buttons = container.querySelectorAll('button');
      const resultButton = Array.from(buttons).find((btn) =>
        btn.textContent?.includes('Implement auth API'),
      );

      expect(resultButton).toBeDefined();
      if (resultButton) await user.click(resultButton);

      expect(mockOnResultClick).toHaveBeenCalledWith(
        'work_item',
        'plan-1',
        'work-1',
      );
    });
  });

  describe('Text Highlighting', () => {
    it('highlights matched text in title', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      // Check for mark tag (highlight)
      const mark = screen.getByText('auth');
      expect(mark.tagName).toBe('MARK');
    });

    it('highlights matched text in description', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="authentication"
          onResultClick={mockOnResultClick}
        />,
      );

      const marks = screen.getAllByText(/authentication/i);
      expect(marks.some((mark) => mark.tagName === 'MARK')).toBe(true);
    });
  });

  describe('Description Truncation', () => {
    it('truncates long descriptions', () => {
      const longDescResult: SearchResult[] = [
        {
          id: 'plan-1',
          type: 'plan',
          title: 'Test Plan',
          description: 'a'.repeat(150), // 150 characters
        },
      ];

      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={longDescResult}
          query="test"
          onResultClick={mockOnResultClick}
        />,
      );

      const description = screen.getByText(/aaa\.\.\.$/);
      expect(description).toBeInTheDocument();
    });

    it('does not truncate short descriptions', () => {
      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      // Check for description text (may be highlighted)
      expect(container.textContent).toContain(
        'Complete authentication system implementation',
      );
      expect(container.textContent).not.toContain('...');
    });

    it('handles missing descriptions', () => {
      const noDescResult: SearchResult[] = [
        {
          id: 'plan-1',
          type: 'plan',
          title: 'Test Plan',
          description: '',
        },
      ];

      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={noDescResult}
          query="test"
          onResultClick={mockOnResultClick}
        />,
      );

      expect(container.textContent).toContain('Test Plan');
    });
  });

  describe('Accessibility', () => {
    it('results are keyboard accessible buttons', () => {
      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const buttons = screen.getAllByRole('button');
      const resultButton = buttons.find((btn) =>
        btn.textContent?.includes('Authentication Plan'),
      );
      expect(resultButton).toBeDefined();
      expect(resultButton).toBeInTheDocument();
    });

    it('has proper heading', () => {
      renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const heading = screen.getByRole('heading', { name: /plans \(1\)/i });
      expect(heading).toBeInTheDocument();
    });

    it('hover states work correctly', async () => {
      const user = userEvent.setup();

      const { container } = renderWithProviders(
        <SearchResultGroup
          title="Plans"
          results={planResults}
          query="auth"
          onResultClick={mockOnResultClick}
        />,
      );

      const buttons = screen.getAllByRole('button');
      const resultButton = buttons.find((btn) =>
        btn.textContent?.includes('Authentication Plan'),
      );

      expect(resultButton).toBeDefined();
      if (resultButton) await user.hover(resultButton);

      // Button should have hover class
      expect(resultButton).toHaveClass('hover:bg-gray-50');
    });
  });
});
