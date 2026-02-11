import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlanOverviewCard } from '../PlanOverviewCard';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function renderWithRouter(ui: React.ReactElement) {
  return render(<BrowserRouter>{ui}</BrowserRouter>);
}

describe('PlanOverviewCard', () => {
  const mockPlan = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    title: 'Planning Bounded Context',
    description:
      'Implement planning domain with DDD patterns and clean architecture',
    updatedAt: new Date('2026-02-11T10:00:00Z'),
  };

  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it('renders plan title', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('Planning Bounded Context')).toBeInTheDocument();
  });

  it('truncates long titles to 60 characters', () => {
    const longTitlePlan = {
      ...mockPlan,
      title:
        'This is a very long plan title that should be truncated because it exceeds sixty characters',
    };

    renderWithRouter(
      <PlanOverviewCard
        plan={longTitlePlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const titleElement = screen.getByText(/This is a very long plan title/);
    expect(titleElement.textContent).toMatch(/\.\.\.$/);
    expect(titleElement.textContent?.length).toBeLessThanOrEqual(63); // 60 + "..."
  });

  it('renders description', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(
      screen.getByText(/Implement planning domain with DDD patterns/),
    ).toBeInTheDocument();
  });

  it('truncates long descriptions to 120 characters', () => {
    const longDescPlan = {
      ...mockPlan,
      description:
        'This is a very long description that should be truncated because it exceeds one hundred and twenty characters in total length and we want to keep the UI clean',
    };

    renderWithRouter(
      <PlanOverviewCard
        plan={longDescPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const descElement = screen.getByText(/This is a very long description/);
    expect(descElement.textContent).toMatch(/\.\.\.$/);
    expect(descElement.textContent?.length).toBeLessThanOrEqual(123); // 120 + "..."
  });

  it('shows "No description" when description is missing', () => {
    const { description, ...planWithoutDescription } = mockPlan;
    const noPlan = planWithoutDescription;

    renderWithRouter(
      <PlanOverviewCard
        plan={noPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('No description')).toBeInTheDocument();
  });

  it('calculates and displays progress correctly', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('50%')).toBeInTheDocument();
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
  });

  it('displays 0% progress when no work items exist', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={0}
        workItemCount={0}
        completedWorkItemCount={0}
      />,
    );

    expect(screen.getByText('0%')).toBeInTheDocument();
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '0');
  });

  it('applies correct color for low progress (red, 0-33%)', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={30}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('33%')).toBeInTheDocument();
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveClass('bg-red-500');
  });

  it('applies correct color for medium progress (yellow, 34-66%)', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('50%')).toBeInTheDocument();
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveClass('bg-yellow-500');
  });

  it('applies correct color for high progress (green, 67-100%)', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={14}
      />,
    );

    expect(screen.getByText('70%')).toBeInTheDocument();
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveClass('bg-green-500');
  });

  it('displays epic count badge with correct pluralization', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('5 Epics')).toBeInTheDocument();
  });

  it('displays singular "Epic" when count is 1', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={1}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('1 Epic')).toBeInTheDocument();
  });

  it('displays work item count badge with correct pluralization', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText('20 Work Items')).toBeInTheDocument();
  });

  it('displays singular "Work Item" when count is 1', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={1}
        completedWorkItemCount={0}
      />,
    );

    expect(screen.getByText('1 Work Item')).toBeInTheDocument();
  });

  it('displays relative time for last update', () => {
    const recentPlan = {
      ...mockPlan,
      updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    };

    renderWithRouter(
      <PlanOverviewCard
        plan={recentPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    expect(screen.getByText(/Updated 2 hours ago/)).toBeInTheDocument();
  });

  it('navigates to plan detail page when clicked', async () => {
    const user = userEvent.setup();

    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    await user.click(card);

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/123e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('navigates to plan detail page when Enter key is pressed', async () => {
    const user = userEvent.setup();

    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    card.focus();
    await user.keyboard('{Enter}');

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/123e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('navigates to plan detail page when Space key is pressed', async () => {
    const user = userEvent.setup();

    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    card.focus();
    await user.keyboard(' ');

    expect(mockNavigate).toHaveBeenCalledWith(
      '/plans/123e4567-e89b-12d3-a456-426614174000',
    );
  });

  it('does not navigate when other keys are pressed', async () => {
    const user = userEvent.setup();

    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    card.focus();
    await user.keyboard('a');

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('has hover shadow effect', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    expect(card).toHaveClass('hover:shadow-md');
  });

  it('is keyboard accessible as button', () => {
    renderWithRouter(
      <PlanOverviewCard
        plan={mockPlan}
        epicCount={5}
        workItemCount={20}
        completedWorkItemCount={10}
      />,
    );

    const card = screen.getByRole('button');
    // Button elements are focusable by default, no explicit tabIndex needed
    expect(card).toBeInTheDocument();
    expect(card.tagName).toBe('BUTTON');
  });
});
