import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchResults } from '../../../api/types/search';
import { renderWithProviders } from '../../../test/utils';
import * as recentSearchesUtils from '../../../utils/recent-searches';
import { SearchModal } from '../SearchModal';

// Mock useSearch hook
const mockUseSearch = vi.fn();
vi.mock('../../../api/hooks/useSearch', () => ({
  useSearch: (query: string) => mockUseSearch(query),
}));

// Mock recent searches utilities
vi.mock('../../../utils/recent-searches', () => ({
  getRecentSearches: vi.fn(),
  addRecentSearch: vi.fn(),
  clearRecentSearches: vi.fn(),
}));

describe('SearchModal', () => {
  const mockOnClose = vi.fn();
  const mockOnQueryChange = vi.fn();
  const mockOnResultClick = vi.fn();

  const defaultProps = {
    query: '',
    debouncedQuery: '',
    onQueryChange: mockOnQueryChange,
    onClose: mockOnClose,
    onResultClick: mockOnResultClick,
  };

  const mockSearchResults: SearchResults = {
    plans: [
      {
        id: 'plan-1',
        type: 'plan',
        title: 'Authentication Plan',
        description: 'Plan for auth features',
      },
    ],
    epics: [
      {
        id: 'epic-1',
        type: 'epic',
        title: 'Auth Epic',
        description: 'Epic for authentication',
        planId: 'plan-1',
        planName: 'Authentication Plan',
      },
    ],
    workItems: [
      {
        id: 'work-1',
        type: 'work_item',
        title: 'Implement auth API',
        description: 'API endpoint for authentication',
        planId: 'plan-1',
        planName: 'Authentication Plan',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(recentSearchesUtils.getRecentSearches).mockReturnValue([]);
  });

  describe('Rendering', () => {
    it('renders search input', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const input = screen.getByRole('textbox', { name: /search input/i });
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute(
        'placeholder',
        'Search plans, epics, work items...',
      );
    });

    it('renders modal dialog', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog', { name: /search dialog/i });
      expect(dialog).toBeInTheDocument();
      expect(dialog).toHaveAttribute('aria-modal', 'true');
    });

    it('focuses input on mount', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const input = screen.getByRole('textbox', { name: /search input/i });
      expect(input).toHaveFocus();
    });
  });

  describe('Search Input', () => {
    it('displays current query', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(
        <SearchModal {...defaultProps} query="authentication" />,
      );

      const input = screen.getByRole('textbox', { name: /search input/i });
      expect(input).toHaveValue('authentication');
    });

    it('calls onQueryChange when typing', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const input = screen.getByRole('textbox', { name: /search input/i });
      await user.type(input, 'auth');

      expect(mockOnQueryChange).toHaveBeenCalledWith('a');
      expect(mockOnQueryChange).toHaveBeenCalledWith('u');
      expect(mockOnQueryChange).toHaveBeenCalledWith('t');
      expect(mockOnQueryChange).toHaveBeenCalledWith('h');
    });

    it('shows clear button when query exists', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(
        <SearchModal {...defaultProps} query="authentication" />,
      );

      const clearButton = screen.getByRole('button', { name: /clear search/i });
      expect(clearButton).toBeInTheDocument();
    });

    it('clears query when clear button clicked', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(
        <SearchModal {...defaultProps} query="authentication" />,
      );

      const clearButton = screen.getByRole('button', { name: /clear search/i });
      await user.click(clearButton);

      expect(mockOnQueryChange).toHaveBeenCalledWith('');
    });
  });

  describe('Recent Searches', () => {
    it('displays recent searches when no query', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });
      vi.mocked(recentSearchesUtils.getRecentSearches).mockReturnValue([
        'auth',
        'plan',
      ]);

      renderWithProviders(<SearchModal {...defaultProps} />);

      expect(screen.getByText('Recent Searches')).toBeInTheDocument();
      expect(screen.getByText('auth')).toBeInTheDocument();
      expect(screen.getByText('plan')).toBeInTheDocument();
    });

    it('hides recent searches when query exists', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });
      vi.mocked(recentSearchesUtils.getRecentSearches).mockReturnValue([
        'auth',
        'plan',
      ]);

      renderWithProviders(<SearchModal {...defaultProps} query="test" />);

      expect(screen.queryByText('Recent Searches')).not.toBeInTheDocument();
    });

    it('applies recent search when clicked', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });
      vi.mocked(recentSearchesUtils.getRecentSearches).mockReturnValue([
        'auth',
      ]);

      renderWithProviders(<SearchModal {...defaultProps} />);

      const recentButton = screen.getByRole('button', { name: /auth/i });
      await user.click(recentButton);

      expect(mockOnQueryChange).toHaveBeenCalledWith('auth');
    });

    it('clears recent searches when clear button clicked', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });
      vi.mocked(recentSearchesUtils.getRecentSearches).mockReturnValue([
        'auth',
      ]);

      renderWithProviders(<SearchModal {...defaultProps} />);

      const clearButton = screen.getByRole('button', { name: /clear/i });
      await user.click(clearButton);

      expect(recentSearchesUtils.clearRecentSearches).toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('shows loading spinner during search', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: true });

      const { container } = renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="auth" />,
      );

      // Check for loading text in output element
      expect(container.textContent).toContain('Searching...');
    });

    it('does not show loading spinner without query', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: true });

      renderWithProviders(<SearchModal {...defaultProps} />);

      expect(screen.queryByText('Searching...')).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('shows empty state when no results', () => {
      mockUseSearch.mockReturnValue({
        data: { plans: [], epics: [], workItems: [] },
        isLoading: false,
      });

      renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="xyz" />,
      );

      expect(
        screen.getByText(/no results found for "xyz"/i),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/try different keywords or check your spelling/i),
      ).toBeInTheDocument();
    });

    it('does not show empty state while loading', () => {
      mockUseSearch.mockReturnValue({
        data: undefined,
        isLoading: true,
      });

      renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="xyz" />,
      );

      expect(screen.queryByText(/no results found/i)).not.toBeInTheDocument();
    });
  });

  describe('Search Results', () => {
    it('displays plan results', () => {
      mockUseSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false,
      });

      const { container } = renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="auth" />,
      );

      expect(screen.getByText('Plans (1)')).toBeInTheDocument();
      expect(container.textContent).toContain('Authentication Plan');
    });

    it('displays epic results', () => {
      mockUseSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false,
      });

      const { container } = renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="auth" />,
      );

      expect(screen.getByText('Epics (1)')).toBeInTheDocument();
      expect(container.textContent).toContain('Auth Epic');
    });

    it('displays work item results', () => {
      mockUseSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false,
      });

      const { container } = renderWithProviders(
        <SearchModal {...defaultProps} debouncedQuery="auth" />,
      );

      expect(screen.getByText('Work Items (1)')).toBeInTheDocument();
      expect(container.textContent).toContain('Implement auth API');
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('closes modal when Escape pressed with empty query', async () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      });
      document.dispatchEvent(event);

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it('clears query when Escape pressed with query', async () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(
        <SearchModal {...defaultProps} query="authentication" />,
      );

      const event = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      });
      document.dispatchEvent(event);

      await waitFor(() => {
        expect(mockOnQueryChange).toHaveBeenCalledWith('');
      });
    });
  });

  describe('Backdrop Click', () => {
    it('closes modal when backdrop clicked', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const backdrop = screen.getByRole('dialog');
      await user.click(backdrop);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('does not close when modal content clicked', async () => {
      const user = userEvent.setup();
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const input = screen.getByRole('textbox', { name: /search input/i });
      await user.click(input);

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAttribute('aria-label', 'Search dialog');
    });

    it('input has proper label', () => {
      mockUseSearch.mockReturnValue({ data: undefined, isLoading: false });

      renderWithProviders(<SearchModal {...defaultProps} />);

      const input = screen.getByRole('textbox', { name: /search input/i });
      expect(input).toHaveAttribute('aria-label', 'Search input');
    });
  });
});
