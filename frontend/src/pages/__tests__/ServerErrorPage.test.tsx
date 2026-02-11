import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ServerErrorPage } from '../ServerErrorPage';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock env for development mode testing
vi.mock('../../config/env', () => ({
  env: {
    app: {
      debugMode: false,
    },
  },
}));

describe('ServerErrorPage', () => {
  it('renders 500 error message', () => {
    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Server Error')).toBeInTheDocument();
    expect(
      screen.getByText(/something went wrong on our end/i),
    ).toBeInTheDocument();
  });

  it('renders icon', () => {
    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    const icon = screen.getByRole('main').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('renders action buttons', () => {
    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('button', { name: /try again/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /go to dashboard/i }),
    ).toBeInTheDocument();
  });

  it('reloads page when try again button clicked', async () => {
    const user = userEvent.setup();
    const originalLocation = window.location;

    // Mock window.location.reload
    (window as unknown as { location: typeof originalLocation }).location = {
      ...originalLocation,
      reload: vi.fn(),
    };

    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    const tryAgainButton = screen.getByRole('button', { name: /try again/i });
    await user.click(tryAgainButton);

    expect(window.location.reload).toHaveBeenCalledTimes(1);

    // Restore window.location
    (window as unknown as { location: typeof originalLocation }).location =
      originalLocation;
  });

  it('navigates to dashboard when button clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    const dashboardButton = screen.getByRole('button', {
      name: /go to dashboard/i,
    });
    await user.click(dashboardButton);

    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('calls custom retry handler when provided', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <MemoryRouter>
        <ServerErrorPage onRetry={onRetry} />
      </MemoryRouter>,
    );

    const tryAgainButton = screen.getByRole('button', { name: /try again/i });
    await user.click(tryAgainButton);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has proper semantic HTML', () => {
    render(
      <MemoryRouter>
        <ServerErrorPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
