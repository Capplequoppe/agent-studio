import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { NotFoundPage } from '../NotFoundPage';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('NotFoundPage', () => {
  it('renders 404 error message', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Page Not Found')).toBeInTheDocument();
    expect(
      screen.getByText(/the page you're looking for doesn't exist/i),
    ).toBeInTheDocument();
  });

  it('renders icon', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    const icon = screen.getByRole('main').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('renders navigation buttons', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('button', { name: /go to dashboard/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /view all plans/i }),
    ).toBeInTheDocument();
  });

  it('navigates to dashboard when button clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    const dashboardButton = screen.getByRole('button', {
      name: /go to dashboard/i,
    });
    await user.click(dashboardButton);

    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('navigates to plans when button clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    const plansButton = screen.getByRole('button', { name: /view all plans/i });
    await user.click(plansButton);

    expect(mockNavigate).toHaveBeenCalledWith('/plans');
  });

  it('has proper semantic HTML', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
