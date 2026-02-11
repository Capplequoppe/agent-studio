import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyPlansState } from '../EmptyPlansState';

describe('EmptyPlansState', () => {
  it('renders empty state with icon and message', () => {
    render(<EmptyPlansState onCreatePlan={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: 'No plans yet' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Get started by creating your first execution plan/),
    ).toBeInTheDocument();
  });

  it('calls onCreatePlan when create button is clicked', async () => {
    const user = userEvent.setup();
    const handleCreatePlan = vi.fn();

    render(<EmptyPlansState onCreatePlan={handleCreatePlan} />);

    const button = screen.getByRole('button', {
      name: 'Create Your First Plan',
    });
    await user.click(button);

    expect(handleCreatePlan).toHaveBeenCalledOnce();
  });

  it('shows import button when onImportPlan is provided', () => {
    render(<EmptyPlansState onCreatePlan={vi.fn()} onImportPlan={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: 'Create Your First Plan' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Import from Markdown' }),
    ).toBeInTheDocument();
  });

  it('calls onImportPlan when import button is clicked', async () => {
    const user = userEvent.setup();
    const handleImportPlan = vi.fn();

    render(
      <EmptyPlansState
        onCreatePlan={vi.fn()}
        onImportPlan={handleImportPlan}
      />,
    );

    const button = screen.getByRole('button', { name: 'Import from Markdown' });
    await user.click(button);

    expect(handleImportPlan).toHaveBeenCalledOnce();
  });

  it('does not show import button when onImportPlan is not provided', () => {
    render(<EmptyPlansState onCreatePlan={vi.fn()} />);

    expect(
      screen.getByRole('button', { name: 'Create Your First Plan' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Import from Markdown' }),
    ).not.toBeInTheDocument();
  });
});
