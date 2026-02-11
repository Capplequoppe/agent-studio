import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptySearchResults } from '../EmptySearchResults';

describe('EmptySearchResults', () => {
  it('displays the query in message', () => {
    render(<EmptySearchResults query="authentication" />);

    expect(
      screen.getByText(/no results found for "authentication"/i),
    ).toBeInTheDocument();
  });

  it('shows search icon', () => {
    const { container } = render(<EmptySearchResults query="test" />);

    const icon = container.querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('shows helpful suggestion', () => {
    render(<EmptySearchResults query="xyz" />);

    expect(
      screen.getByText(/try different keywords or check your spelling/i),
    ).toBeInTheDocument();
  });

  it('renders with proper styling', () => {
    render(<EmptySearchResults query="test" />);

    const heading = screen.getByText(/no results found/i);
    expect(heading).toHaveClass('text-lg', 'font-semibold', 'text-gray-900');
  });

  it('handles special characters in query', () => {
    render(<EmptySearchResults query="<script>alert('xss')</script>" />);

    // React should escape the text
    expect(
      screen.getByText(
        /no results found for "<script>alert\('xss'\)<\/script>"/i,
      ),
    ).toBeInTheDocument();
  });

  it('handles empty query', () => {
    render(<EmptySearchResults query="" />);

    expect(screen.getByText(/no results found for ""/i)).toBeInTheDocument();
  });

  it('is accessible with proper heading', () => {
    render(<EmptySearchResults query="test" />);

    const heading = screen.getByRole('heading', {
      name: /no results found for "test"/i,
    });
    expect(heading).toBeInTheDocument();
  });
});
