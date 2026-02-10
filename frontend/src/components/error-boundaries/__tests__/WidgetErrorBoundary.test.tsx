import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WidgetErrorBoundary } from '../WidgetErrorBoundary';

function ThrowError(): never {
  throw new Error('Widget test error');
}

describe('WidgetErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <WidgetErrorBoundary widgetName="Status Badge">
        <div>Badge content</div>
      </WidgetErrorBoundary>,
    );

    expect(screen.getByText('Badge content')).toBeInTheDocument();
  });

  it('renders minimal fallback when error occurs', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <WidgetErrorBoundary widgetName="Status Badge">
        <ThrowError />
      </WidgetErrorBoundary>,
    );

    expect(screen.getByText(/Status Badge error/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('renders custom fallback when provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <WidgetErrorBoundary
        widgetName="Badge"
        fallback={<span>Unavailable</span>}
      >
        <ThrowError />
      </WidgetErrorBoundary>,
    );

    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
  });

  it('uses default widget name when not provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <WidgetErrorBoundary>
        <ThrowError />
      </WidgetErrorBoundary>,
    );

    expect(screen.getByText(/Widget error/i)).toBeInTheDocument();
  });
});
