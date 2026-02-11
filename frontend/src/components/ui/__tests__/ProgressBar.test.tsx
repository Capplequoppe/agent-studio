import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProgressBar } from '../ProgressBar';

describe('ProgressBar', () => {
  describe('Rendering', () => {
    it('renders with basic props', () => {
      render(<ProgressBar value={50} />);

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toBeInTheDocument();
      expect(progressbar).toHaveAttribute('aria-valuenow', '50');
      expect(progressbar).toHaveAttribute('aria-valuemin', '0');
      expect(progressbar).toHaveAttribute('aria-valuemax', '100');
    });

    it('displays percentage by default', () => {
      render(<ProgressBar value={75} />);

      expect(screen.getByText('75%')).toBeInTheDocument();
    });

    it('displays custom label', () => {
      render(<ProgressBar value={45} label="Syncing with GitLab..." />);

      expect(screen.getByText('Syncing with GitLab...')).toBeInTheDocument();
      expect(screen.getByText('45%')).toBeInTheDocument();
    });

    it('hides percentage when showPercentage is false', () => {
      render(<ProgressBar value={60} showPercentage={false} />);

      expect(screen.queryByText('60%')).not.toBeInTheDocument();
    });

    it('displays cancel button when onCancel is provided', () => {
      const onCancel = vi.fn();
      render(<ProgressBar value={30} onCancel={onCancel} />);

      expect(
        screen.getByRole('button', { name: /cancel/i }),
      ).toBeInTheDocument();
    });

    it('does not display cancel button when onCancel is not provided', () => {
      render(<ProgressBar value={30} />);

      expect(
        screen.queryByRole('button', { name: /cancel/i }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Value clamping', () => {
    it('clamps negative values to 0', () => {
      render(<ProgressBar value={-10} />);

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '0');
      expect(screen.getByText('0%')).toBeInTheDocument();
    });

    it('clamps values over 100 to 100', () => {
      render(<ProgressBar value={150} />);

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '100');
      expect(screen.getByText('100%')).toBeInTheDocument();
    });
  });

  describe('Size variants', () => {
    it('renders small size', () => {
      const { container } = render(<ProgressBar value={50} size="sm" />);

      const track = container.querySelector('.h-1');
      expect(track).toBeInTheDocument();
    });

    it('renders medium size by default', () => {
      const { container } = render(<ProgressBar value={50} />);

      const track = container.querySelector('.h-2');
      expect(track).toBeInTheDocument();
    });

    it('renders large size', () => {
      const { container } = render(<ProgressBar value={50} size="lg" />);

      const track = container.querySelector('.h-3');
      expect(track).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('calls onCancel when cancel button is clicked', async () => {
      const user = userEvent.setup();
      const onCancel = vi.fn();

      render(<ProgressBar value={50} onCancel={onCancel} />);

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('has correct ARIA attributes', () => {
      render(<ProgressBar value={65} />);

      const progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '65');
      expect(progressbar).toHaveAttribute('aria-valuemin', '0');
      expect(progressbar).toHaveAttribute('aria-valuemax', '100');
    });

    it('updates ARIA attributes when value changes', () => {
      const { rerender } = render(<ProgressBar value={25} />);

      let progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '25');

      rerender(<ProgressBar value={75} />);

      progressbar = screen.getByRole('progressbar');
      expect(progressbar).toHaveAttribute('aria-valuenow', '75');
    });
  });

  describe('Custom styling', () => {
    it('applies custom className', () => {
      const { container } = render(
        <ProgressBar value={50} className="custom-class" />,
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('custom-class');
    });
  });
});
