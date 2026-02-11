import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { PlanNotFoundPage } from '../PlanNotFoundPage';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('PlanNotFoundPage', () => {
  it('renders plan not found message', () => {
    render(
      <MemoryRouter>
        <PlanNotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Plan Not Found')).toBeInTheDocument();
    expect(
      screen.getByText(/this plan doesn't exist or has been deleted/i),
    ).toBeInTheDocument();
  });

  it('renders icon', () => {
    render(
      <MemoryRouter>
        <PlanNotFoundPage />
      </MemoryRouter>,
    );

    const icon = screen.getByRole('main').querySelector('svg');
    expect(icon).toBeInTheDocument();
  });

  it('renders view all plans button', () => {
    render(
      <MemoryRouter>
        <PlanNotFoundPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('button', { name: /view all plans/i }),
    ).toBeInTheDocument();
  });

  it('displays plan ID when available in URL', () => {
    render(
      <MemoryRouter initialEntries={['/plans/test-plan-123']}>
        <Routes>
          <Route path="/plans/:id" element={<PlanNotFoundPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/plan id: test-plan-123/i)).toBeInTheDocument();
  });

  it('navigates to plans when button clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <PlanNotFoundPage />
      </MemoryRouter>,
    );

    const plansButton = screen.getByRole('button', { name: /view all plans/i });
    await user.click(plansButton);

    expect(mockNavigate).toHaveBeenCalledWith('/plans');
  });

  it('has proper semantic HTML', () => {
    render(
      <MemoryRouter>
        <PlanNotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
