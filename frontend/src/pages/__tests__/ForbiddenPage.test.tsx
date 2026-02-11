import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ForbiddenPage } from '../ForbiddenPage';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('ForbiddenPage', () => {
  it('renders 403 error message', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(
      screen.getByText(/you don't have permission to access this resource/i),
    ).toBeInTheDocument();
  });

  it('renders administrator contact message', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(
        /contact your administrator if you believe this is an error/i,
      ),
    ).toBeInTheDocument();
  });

  it('renders icon', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    const icon = screen.getByRole('main').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('renders go to dashboard button', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('button', { name: /go to dashboard/i }),
    ).toBeInTheDocument();
  });

  it('navigates to dashboard when button clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    const dashboardButton = screen.getByRole('button', {
      name: /go to dashboard/i,
    });
    await user.click(dashboardButton);

    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('has proper semantic HTML', () => {
    render(
      <MemoryRouter>
        <ForbiddenPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
