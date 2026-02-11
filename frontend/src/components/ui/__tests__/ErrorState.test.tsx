import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorState } from '../ErrorState';

describe('ErrorState', () => {
  describe('Rendering', () => {
    it('renders title and message', () => {
      render(
        <ErrorState
          title="Unable to load data"
          message="Check your connection and try again"
        />,
      );

      expect(screen.getByText('Unable to load data')).toBeInTheDocument();
      expect(
        screen.getByText('Check your connection and try again'),
      ).toBeInTheDocument();
    });

    it('renders retry button when onRetry is provided', () => {
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
        />,
      );

      expect(
        screen.getByRole('button', { name: /retry/i }),
      ).toBeInTheDocument();
    });

    it('does not render retry button when onRetry is not provided', () => {
      render(<ErrorState title="Error" message="Something went wrong" />);

      expect(
        screen.queryByRole('button', { name: /retry/i }),
      ).not.toBeInTheDocument();
    });

    it('displays retrying state', () => {
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
          isRetrying={true}
        />,
      );

      const button = screen.getByRole('button');
      expect(button).toHaveTextContent('Retrying...');
      expect(button).toBeDisabled();
    });
  });

  describe('Error types', () => {
    it('renders network error type', () => {
      const { container } = render(
        <ErrorState
          type="network"
          title="Network Error"
          message="Connection lost"
        />,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders server error type', () => {
      const { container } = render(
        <ErrorState
          type="server"
          title="Server Error"
          message="Internal server error"
        />,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders notfound error type', () => {
      const { container } = render(
        <ErrorState
          type="notfound"
          title="Not Found"
          message="Resource not found"
        />,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders forbidden error type', () => {
      const { container } = render(
        <ErrorState
          type="forbidden"
          title="Forbidden"
          message="Access denied"
        />,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders generic error type by default', () => {
      const { container } = render(
        <ErrorState title="Error" message="Something went wrong" />,
      );

      expect(container.querySelector('svg')).toBeInTheDocument();
    });
  });

  describe('Size variants', () => {
    it('renders compact size', () => {
      const { container } = render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          size="compact"
        />,
      );

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('p-4');
    });

    it('renders default size', () => {
      const { container } = render(
        <ErrorState title="Error" message="Something went wrong" />,
      );

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('p-8');
    });

    it('renders full size', () => {
      const { container } = render(
        <ErrorState title="Error" message="Something went wrong" size="full" />,
      );

      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('min-h-[60vh]');
    });
  });

  describe('Interactions', () => {
    it('calls onRetry when retry button is clicked', async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
        />,
      );

      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('does not call onRetry when button is disabled (retrying)', async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
          isRetrying={true}
        />,
      );

      const retryButton = screen.getByRole('button');
      await user.click(retryButton);

      // Button is disabled, so click should not trigger onRetry
      expect(onRetry).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has role="alert" for screen readers', () => {
      render(<ErrorState title="Error" message="Something went wrong" />);

      const alert = screen.getByRole('alert');
      expect(alert).toBeInTheDocument();
    });

    it('has aria-live="polite" for dynamic updates', () => {
      render(<ErrorState title="Error" message="Something went wrong" />);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveAttribute('aria-live', 'polite');
    });

    it('retry button has accessible label', () => {
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
        />,
      );

      const button = screen.getByRole('button', { name: 'Retry' });
      expect(button).toBeInTheDocument();
    });

    it('retry button label updates when retrying', () => {
      const onRetry = vi.fn();

      render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          onRetry={onRetry}
          isRetrying={true}
        />,
      );

      const button = screen.getByRole('button', { name: 'Retrying...' });
      expect(button).toBeInTheDocument();
    });
  });

  describe('Custom styling', () => {
    it('applies custom className', () => {
      const { container } = render(
        <ErrorState
          title="Error"
          message="Something went wrong"
          className="custom-class"
        />,
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('custom-class');
    });
  });
});
