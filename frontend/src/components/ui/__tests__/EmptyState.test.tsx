import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Clipboard } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  describe('Full Mode (default)', () => {
    it('renders icon, title, and message', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
        />,
      );

      expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'No items yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Create your first item to get started.'),
      ).toBeInTheDocument();
    });

    it('renders primary action button', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
          action={{
            label: 'Create Item',
            onClick: handleClick,
          }}
        />,
      );

      const button = screen.getByRole('button', { name: 'Create Item' });
      expect(button).toBeInTheDocument();

      await user.click(button);
      expect(handleClick).toHaveBeenCalledOnce();
    });

    it('renders secondary action button', async () => {
      const user = userEvent.setup();
      const handlePrimary = vi.fn();
      const handleSecondary = vi.fn();

      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
          action={{
            label: 'Create Item',
            onClick: handlePrimary,
          }}
          secondary={{
            label: 'Learn More',
            onClick: handleSecondary,
          }}
        />,
      );

      const primaryButton = screen.getByRole('button', { name: 'Create Item' });
      const secondaryButton = screen.getByRole('button', {
        name: 'Learn More',
      });

      expect(primaryButton).toBeInTheDocument();
      expect(secondaryButton).toBeInTheDocument();

      await user.click(secondaryButton);
      expect(handleSecondary).toHaveBeenCalledOnce();
      expect(handlePrimary).not.toHaveBeenCalled();
    });

    it('shows loading state on action button', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
          action={{
            label: 'Create Item',
            onClick: vi.fn(),
            loading: true,
          }}
        />,
      );

      const button = screen.getByRole('button', { name: 'Loading...' });
      expect(button).toBeInTheDocument();
      expect(button).toBeDisabled();
    });

    it('disables action button when loading', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
          action={{
            label: 'Create Item',
            onClick: handleClick,
            loading: true,
          }}
        />,
      );

      const button = screen.getByRole('button', { name: 'Loading...' });
      await user.click(button);

      expect(handleClick).not.toHaveBeenCalled();
    });

    it('renders message as ReactNode', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message={
            <div>
              <p>Line 1</p>
              <p>Line 2</p>
            </div>
          }
        />,
      );

      expect(screen.getByText('Line 1')).toBeInTheDocument();
      expect(screen.getByText('Line 2')).toBeInTheDocument();
    });

    it('customizes icon size and color', () => {
      const { container } = render(
        <EmptyState
          icon={Clipboard}
          iconSize={96}
          iconColor="text-blue-400"
          title="No items yet"
          message="Create your first item to get started."
        />,
      );

      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-blue-400');
      expect(svg).toHaveAttribute('width', '96');
      expect(svg).toHaveAttribute('height', '96');
    });

    it('uses default icon size and color', () => {
      const { container } = render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
        />,
      );

      const svg = container.querySelector('svg');
      expect(svg).toHaveClass('text-gray-400');
      expect(svg).toHaveAttribute('width', '48');
      expect(svg).toHaveAttribute('height', '48');
    });
  });

  describe('Compact Mode', () => {
    it('renders in compact mode', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items"
          message="Items will appear here."
          compact
        />,
      );

      // Compact mode uses h3 instead of h2
      expect(screen.getByRole('heading', { name: 'No items' })).toHaveClass(
        'text-sm',
      );
    });

    it('renders compact action button', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <EmptyState
          icon={Clipboard}
          title="No items"
          message="Items will appear here."
          action={{
            label: 'Add Item',
            onClick: handleClick,
          }}
          compact
        />,
      );

      const button = screen.getByRole('button', { name: 'Add Item' });
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('text-xs');

      await user.click(button);
      expect(handleClick).toHaveBeenCalledOnce();
    });

    it('shows loading state in compact mode', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items"
          message="Items will appear here."
          action={{
            label: 'Add Item',
            onClick: vi.fn(),
            loading: true,
          }}
          compact
        />,
      );

      const button = screen.getByRole('button', { name: 'Loading...' });
      expect(button).toBeInTheDocument();
      expect(button).toBeDisabled();
    });

    it('does not render secondary action in compact mode', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items"
          message="Items will appear here."
          action={{
            label: 'Add Item',
            onClick: vi.fn(),
          }}
          secondary={{
            label: 'Learn More',
            onClick: vi.fn(),
          }}
          compact
        />,
      );

      expect(
        screen.getByRole('button', { name: 'Add Item' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Learn More' }),
      ).not.toBeInTheDocument();
    });

    it('uses smaller icon in compact mode', () => {
      const { container } = render(
        <EmptyState
          icon={Clipboard}
          title="No items"
          message="Items will appear here."
          compact
        />,
      );

      const svg = container.querySelector('svg');
      expect(svg).toHaveAttribute('width', '32');
      expect(svg).toHaveAttribute('height', '32');
    });
  });

  describe('Accessibility', () => {
    it('has aria-live region for announcements', () => {
      const { container } = render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
        />,
      );

      const output = container.querySelector('output');
      expect(output).toHaveAttribute('aria-live', 'polite');
    });

    it('hides icon from screen readers', () => {
      const { container } = render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
        />,
      );

      const svg = container.querySelector('svg');
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });

    it('buttons are keyboard accessible', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();

      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Create your first item to get started."
          action={{
            label: 'Create Item',
            onClick: handleClick,
          }}
        />,
      );

      const button = screen.getByRole('button', { name: 'Create Item' });
      button.focus();
      expect(button).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(handleClick).toHaveBeenCalledOnce();
    });
  });

  describe('No Actions', () => {
    it('renders without action buttons', () => {
      render(
        <EmptyState
          icon={Clipboard}
          title="No items yet"
          message="Items will appear when they are created."
        />,
      );

      expect(
        screen.getByRole('heading', { name: 'No items yet' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText('Items will appear when they are created.'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
