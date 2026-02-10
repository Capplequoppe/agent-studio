import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SectionErrorBoundary } from '../SectionErrorBoundary';

function ThrowError(): never {
  throw new Error('Test error');
}

describe('SectionErrorBoundary', () => {
  it('renders children when no error', () => {
    render(
      <SectionErrorBoundary sectionName="Test">
        <div>Content</div>
      </SectionErrorBoundary>,
    );

    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('renders fallback when error occurs', () => {
    // Suppress console.error for this test
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary sectionName="Test Section">
        <ThrowError />
      </SectionErrorBoundary>,
    );

    expect(screen.getByText(/Test Section Error/i)).toBeInTheDocument();
    expect(screen.getByText(/encountered an error/i)).toBeInTheDocument();
  });

  it('renders custom fallback when provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary
        sectionName="Test"
        fallback={<div>Custom fallback</div>}
      >
        <ThrowError />
      </SectionErrorBoundary>,
    );

    expect(screen.getByText('Custom fallback')).toBeInTheDocument();
    expect(screen.queryByText(/Test Error/i)).not.toBeInTheDocument();
  });

  it('shows Try Again button in fallback', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary sectionName="Test">
        <ThrowError />
      </SectionErrorBoundary>,
    );

    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument();
  });

  it('uses default section name when not provided', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <SectionErrorBoundary>
        <ThrowError />
      </SectionErrorBoundary>,
    );

    expect(screen.getByText(/Section Error/i)).toBeInTheDocument();
  });
});
