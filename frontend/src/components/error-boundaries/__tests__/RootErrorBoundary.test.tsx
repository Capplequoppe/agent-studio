import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RootErrorBoundary } from '../RootErrorBoundary';

function ThrowError(): never {
  throw new Error('Root test error');
}

describe('RootErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <RootErrorBoundary>
        <div>App content</div>
      </RootErrorBoundary>,
    );

    expect(screen.getByText('App content')).toBeInTheDocument();
  });

  it('renders full-page fallback when error occurs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <RootErrorBoundary>
        <ThrowError />
      </RootErrorBoundary>,
    );

    expect(screen.getByText('Application Error')).toBeInTheDocument();
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
  });

  it('shows Reload Page, Try Again, and Go Home buttons', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <RootErrorBoundary>
        <ThrowError />
      </RootErrorBoundary>,
    );

    expect(
      screen.getByRole('button', { name: /reload page/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go home/i })).toBeInTheDocument();
  });
});
