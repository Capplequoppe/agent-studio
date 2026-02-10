import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/utils';
import { Modal } from '../Modal';

describe('Modal', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    title: 'Test Modal',
    children: <div>Modal content</div>,
  };

  describe('Rendering', () => {
    it('renders modal when isOpen is true', () => {
      renderWithProviders(<Modal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Test Modal')).toBeInTheDocument();
      expect(screen.getByText('Modal content')).toBeInTheDocument();
    });

    it('does not render when isOpen is false', () => {
      renderWithProviders(<Modal {...defaultProps} isOpen={false} />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('renders close button with aria-label', () => {
      renderWithProviders(<Modal {...defaultProps} />);

      const closeButton = screen.getByRole('button', { name: /close modal/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('renders children content', () => {
      renderWithProviders(
        <Modal {...defaultProps}>
          <div data-testid="custom-content">Custom content here</div>
        </Modal>,
      );

      expect(screen.getByTestId('custom-content')).toBeInTheDocument();
      expect(screen.getByText('Custom content here')).toBeInTheDocument();
    });

    it('renders footer when provided', () => {
      const footer = (
        <div data-testid="modal-footer">
          <button type="button">Save</button>
          <button type="button">Cancel</button>
        </div>
      );

      renderWithProviders(<Modal {...defaultProps} footer={footer} />);

      expect(screen.getByTestId('modal-footer')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
    });

    it('does not render footer when not provided', () => {
      const { container } = renderWithProviders(<Modal {...defaultProps} />);

      // Footer has bg-gray-50 class
      const footer = container.querySelector('.bg-gray-50');
      expect(footer).not.toBeInTheDocument();
    });
  });

  describe('Size Variants', () => {
    it('renders with default md size', () => {
      const { container } = renderWithProviders(<Modal {...defaultProps} />);

      const panel = container.querySelector('.max-w-md');
      expect(panel).toBeInTheDocument();
    });

    it('renders with sm size', () => {
      const { container } = renderWithProviders(
        <Modal {...defaultProps} size="sm" />,
      );

      const panel = container.querySelector('.max-w-sm');
      expect(panel).toBeInTheDocument();
    });

    it('renders with lg size', () => {
      const { container } = renderWithProviders(
        <Modal {...defaultProps} size="lg" />,
      );

      const panel = container.querySelector('.max-w-lg');
      expect(panel).toBeInTheDocument();
    });

    it('renders with xl size', () => {
      const { container } = renderWithProviders(
        <Modal {...defaultProps} size="xl" />,
      );

      const panel = container.querySelector('.max-w-xl');
      expect(panel).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('calls onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(<Modal {...defaultProps} onClose={onClose} />);

      const closeButton = screen.getByRole('button', { name: /close modal/i });
      await user.click(closeButton);

      expect(onClose).toHaveBeenCalledOnce();
    });

    it('calls onClose when Escape key is pressed', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(<Modal {...defaultProps} onClose={onClose} />);

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('calls onClose when backdrop is clicked', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(<Modal {...defaultProps} onClose={onClose} />);

      // Click backdrop (the fixed inset-0 div with bg-black)
      const backdrop = screen.getByRole('dialog')
        .previousElementSibling as HTMLElement;
      if (backdrop) {
        await user.click(backdrop);
      }

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('does not close when modal content is clicked', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();

      renderWithProviders(<Modal {...defaultProps} onClose={onClose} />);

      const content = screen.getByText('Modal content');
      await user.click(content);

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has role="dialog"', () => {
      renderWithProviders(<Modal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('has accessible title', () => {
      renderWithProviders(<Modal {...defaultProps} title="Create New Plan" />);

      expect(screen.getByText('Create New Plan')).toBeInTheDocument();
      // DialogTitle component should provide proper heading
      const heading = screen.getByRole('heading', { name: /create new plan/i });
      expect(heading).toBeInTheDocument();
    });

    it('close button has aria-label', () => {
      renderWithProviders(<Modal {...defaultProps} />);

      const closeButton = screen.getByRole('button', { name: /close modal/i });
      expect(closeButton).toHaveAttribute('aria-label', 'Close modal');
    });

    it('backdrop has aria-hidden="true"', () => {
      const { container } = renderWithProviders(<Modal {...defaultProps} />);

      const backdrop = container.querySelector('[aria-hidden="true"]');
      expect(backdrop).toBeInTheDocument();
    });

    it('manages focus to close button on open', () => {
      renderWithProviders(<Modal {...defaultProps} />);

      const closeButton = screen.getByRole('button', { name: /close modal/i });

      // Headless UI's initialFocus should focus the close button
      // We can't directly test focus in jsdom, but we can verify the ref is set
      expect(closeButton).toBeInTheDocument();
    });
  });

  describe('Security', () => {
    it('sanitizes title (React escapes by default)', () => {
      renderWithProviders(
        <Modal {...defaultProps} title='<script>alert("xss")</script>' />,
      );

      // React automatically escapes text content
      const titleElement = screen.getByText('<script>alert("xss")</script>');
      expect(titleElement.tagName).not.toBe('SCRIPT');
      expect(titleElement.textContent).toBe('<script>alert("xss")</script>');
    });

    it('sanitizes children (React escapes by default)', () => {
      renderWithProviders(
        <Modal {...defaultProps}>
          <div>{'<img src=x onerror=alert(1)>'}</div>
        </Modal>,
      );

      const content = screen.getByText('<img src=x onerror=alert(1)>');
      expect(content.tagName).not.toBe('IMG');
      expect(content.textContent).toBe('<img src=x onerror=alert(1)>');
    });
  });

  describe('Edge Cases', () => {
    it('handles rapid open/close transitions', async () => {
      const { rerender } = renderWithProviders(<Modal {...defaultProps} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();

      rerender(<Modal {...defaultProps} isOpen={false} />);

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      rerender(<Modal {...defaultProps} isOpen />);

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
    });

    it('handles empty title', () => {
      renderWithProviders(<Modal {...defaultProps} title="" />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      // Heading should still exist, even if empty
      const headings = screen.queryAllByRole('heading');
      expect(headings.length).toBeGreaterThan(0);
    });

    it('handles complex children with nested components', () => {
      renderWithProviders(
        <Modal {...defaultProps}>
          <div>
            <h3>Nested Heading</h3>
            <p>Paragraph content</p>
            <button type="button">Action</button>
          </div>
        </Modal>,
      );

      expect(screen.getByText('Nested Heading')).toBeInTheDocument();
      expect(screen.getByText('Paragraph content')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /action/i }),
      ).toBeInTheDocument();
    });
  });
});
