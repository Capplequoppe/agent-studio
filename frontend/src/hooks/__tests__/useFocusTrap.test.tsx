import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useFocusTrap } from '../useFocusTrap';

function TestComponent({ isActive }: { isActive: boolean }) {
  const containerRef = useFocusTrap<HTMLDivElement>(isActive);

  return (
    <div ref={containerRef}>
      <button type="button">First</button>
      <button type="button">Middle</button>
      <button type="button">Last</button>
    </div>
  );
}

describe('useFocusTrap', () => {
  it('focuses first element when activated', () => {
    render(<TestComponent isActive={true} />);
    const firstButton = screen.getByRole('button', { name: 'First' });
    expect(firstButton).toHaveFocus();
  });

  it('does not focus when inactive', () => {
    render(<TestComponent isActive={false} />);
    const firstButton = screen.getByRole('button', { name: 'First' });
    expect(firstButton).not.toHaveFocus();
  });

  it('traps Tab navigation within container', async () => {
    const user = userEvent.setup();
    render(<TestComponent isActive={true} />);

    const firstButton = screen.getByRole('button', { name: 'First' });
    const middleButton = screen.getByRole('button', { name: 'Middle' });
    const lastButton = screen.getByRole('button', { name: 'Last' });

    // Tab from first to middle
    await user.tab();
    expect(middleButton).toHaveFocus();

    // Tab from middle to last
    await user.tab();
    expect(lastButton).toHaveFocus();

    // Tab from last should cycle to first
    await user.tab();
    expect(firstButton).toHaveFocus();
  });

  it('traps Shift+Tab navigation within container', async () => {
    const user = userEvent.setup();
    render(<TestComponent isActive={true} />);

    const lastButton = screen.getByRole('button', { name: 'Last' });

    // Shift+Tab from first should cycle to last
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(lastButton).toHaveFocus();
  });

  it('restores focus to previously focused element on deactivation', () => {
    const { rerender } = render(
      <>
        <button type="button">Outside</button>
        <TestComponent isActive={false} />
      </>,
    );

    const outsideButton = screen.getByRole('button', { name: 'Outside' });
    outsideButton.focus();
    expect(outsideButton).toHaveFocus();

    // Activate trap
    rerender(
      <>
        <button type="button">Outside</button>
        <TestComponent isActive={true} />
      </>,
    );

    const firstButton = screen.getByRole('button', { name: 'First' });
    expect(firstButton).toHaveFocus();

    // Deactivate trap
    rerender(
      <>
        <button type="button">Outside</button>
        <TestComponent isActive={false} />
      </>,
    );

    expect(outsideButton).toHaveFocus();
  });
});
