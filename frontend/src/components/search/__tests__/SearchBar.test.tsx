import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/utils';
import { SearchBar } from '../SearchBar';

// Mock SearchModal since it's tested separately
vi.mock('../SearchModal', () => ({
  SearchModal: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="search-modal">
      <button type="button" onClick={onClose}>
        Close Modal
      </button>
    </div>
  ),
}));

describe('SearchBar', () => {
  it('renders search button', () => {
    renderWithProviders(<SearchBar />);

    const button = screen.getByRole('button', { name: /open search/i });
    expect(button).toBeInTheDocument();
  });

  it('shows search icon', () => {
    renderWithProviders(<SearchBar />);

    const button = screen.getByRole('button', { name: /open search/i });
    expect(button).toBeInTheDocument();
    expect(button.querySelector('svg')).toBeInTheDocument();
  });

  it('shows keyboard shortcut hint', () => {
    renderWithProviders(<SearchBar />);

    const kbd = screen.getByText('⌘K');
    expect(kbd).toBeInTheDocument();
  });

  it('opens modal when button clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchBar />);

    const button = screen.getByRole('button', { name: /open search/i });
    await user.click(button);

    expect(screen.getByTestId('search-modal')).toBeInTheDocument();
  });

  it('opens modal when Cmd+K pressed', async () => {
    const { waitFor } = await import('@testing-library/react');
    renderWithProviders(<SearchBar />);

    // Simulate Cmd+K (Mac)
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      metaKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);

    await waitFor(() => {
      expect(screen.getByTestId('search-modal')).toBeInTheDocument();
    });
  });

  it('opens modal when Ctrl+K pressed', async () => {
    const { waitFor } = await import('@testing-library/react');
    renderWithProviders(<SearchBar />);

    // Simulate Ctrl+K (Windows/Linux)
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    document.dispatchEvent(event);

    await waitFor(() => {
      expect(screen.getByTestId('search-modal')).toBeInTheDocument();
    });
  });

  it('closes modal when close handler called', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SearchBar />);

    // Open modal
    const button = screen.getByRole('button', { name: /open search/i });
    await user.click(button);

    expect(screen.getByTestId('search-modal')).toBeInTheDocument();

    // Close modal
    const closeButton = screen.getByRole('button', { name: /close modal/i });
    await user.click(closeButton);

    expect(screen.queryByTestId('search-modal')).not.toBeInTheDocument();
  });

  it('does not open modal when other keys pressed', () => {
    renderWithProviders(<SearchBar />);

    // Try other shortcuts that shouldn't work
    const events = [
      new KeyboardEvent('keydown', { key: 'k', bubbles: true }), // Just 'k'
      new KeyboardEvent('keydown', { key: 's', metaKey: true, bubbles: true }), // Cmd+S
      new KeyboardEvent('keydown', { key: 'j', ctrlKey: true, bubbles: true }), // Ctrl+J
    ];

    for (const event of events) {
      document.dispatchEvent(event);
    }

    expect(screen.queryByTestId('search-modal')).not.toBeInTheDocument();
  });

  it('is accessible', () => {
    renderWithProviders(<SearchBar />);

    const button = screen.getByRole('button', { name: /open search/i });
    expect(button).toHaveAttribute('aria-label', 'Open search');
  });
});
