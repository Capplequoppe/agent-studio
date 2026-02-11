import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OfflineIndicator } from './OfflineIndicator';

// Mock the useOnlineStatus hook
vi.mock('../../hooks/useOnlineStatus', () => ({
  useOnlineStatus: vi.fn(),
}));

// Import the mocked hook
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

describe('OfflineIndicator', () => {
  it('renders nothing when online', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(true);

    const { container } = render(<OfflineIndicator />);

    expect(container.firstChild).toBeNull();
  });

  it('renders offline banner when offline', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    expect(
      screen.getByText("You're offline. Some features may not work."),
    ).toBeInTheDocument();
  });

  it('displays WifiOff icon when offline', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    // Check for icon by aria-hidden attribute (lucide-react icons have this)
    const icon = screen
      .getByRole('status')
      .querySelector('[aria-hidden="true"]');
    expect(icon).toBeInTheDocument();
  });

  it('has correct ARIA attributes for accessibility', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
  });

  it('applies correct styling classes when offline', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('bg-yellow-50');
    expect(banner).toHaveClass('border-b');
    expect(banner).toHaveClass('border-yellow-200');
    expect(banner).toHaveClass('z-40');
    expect(banner).toHaveClass('animate-slide-down');
  });

  it('uses output element for screen reader announcements', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    const { container } = render(<OfflineIndicator />);

    const outputElement = container.querySelector('output');
    expect(outputElement).toBeInTheDocument();
  });

  it('transitions from visible to hidden when going online', () => {
    const { rerender } = render(<OfflineIndicator />);

    // Start offline
    vi.mocked(useOnlineStatus).mockReturnValue(false);
    rerender(<OfflineIndicator />);

    expect(
      screen.getByText("You're offline. Some features may not work."),
    ).toBeInTheDocument();

    // Go online
    vi.mocked(useOnlineStatus).mockReturnValue(true);
    rerender(<OfflineIndicator />);

    expect(
      screen.queryByText("You're offline. Some features may not work."),
    ).not.toBeInTheDocument();
  });

  it('transitions from hidden to visible when going offline', () => {
    const { rerender } = render(<OfflineIndicator />);

    // Start online
    vi.mocked(useOnlineStatus).mockReturnValue(true);
    rerender(<OfflineIndicator />);

    expect(
      screen.queryByText("You're offline. Some features may not work."),
    ).not.toBeInTheDocument();

    // Go offline
    vi.mocked(useOnlineStatus).mockReturnValue(false);
    rerender(<OfflineIndicator />);

    expect(
      screen.getByText("You're offline. Some features may not work."),
    ).toBeInTheDocument();
  });

  it('has full-width layout', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('w-full');
  });

  it('has appropriate padding', () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);

    render(<OfflineIndicator />);

    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('px-4');
    expect(banner).toHaveClass('py-3');
  });
});
