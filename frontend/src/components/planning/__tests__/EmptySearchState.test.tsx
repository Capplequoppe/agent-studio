import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptySearchState } from '../EmptySearchState';

describe('EmptySearchState', () => {
  it('renders empty state with query in title', () => {
    render(<EmptySearchState query="authentication" onClearSearch={vi.fn()} />);

    expect(
      screen.getByRole('heading', {
        name: 'No results found for "authentication"',
      }),
    ).toBeInTheDocument();
  });

  it('shows search suggestions', () => {
    render(<EmptySearchState query="test" onClearSearch={vi.fn()} />);

    expect(screen.getByText('Try these suggestions:')).toBeInTheDocument();
    expect(screen.getByText('Check your spelling')).toBeInTheDocument();
    expect(screen.getByText('Use different keywords')).toBeInTheDocument();
    expect(screen.getByText('Try more general terms')).toBeInTheDocument();
    expect(
      screen.getByText('Remove filters to broaden your search'),
    ).toBeInTheDocument();
  });

  it('calls onClearSearch when clear button is clicked', async () => {
    const user = userEvent.setup();
    const handleClearSearch = vi.fn();

    render(<EmptySearchState query="test" onClearSearch={handleClearSearch} />);

    const button = screen.getByRole('button', { name: 'Clear Search' });
    await user.click(button);

    expect(handleClearSearch).toHaveBeenCalledOnce();
  });
});
