/**
 * SyncStatusIndicator Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { SyncStatus } from '../../../utils/sync-status';
import { SyncStatusIndicator } from '../SyncStatusIndicator';

describe('SyncStatusIndicator', () => {
  it('renders synced status with green indicator', () => {
    render(<SyncStatusIndicator status="synced" />);

    // Check label text
    expect(screen.getByText(/Synced/i)).toBeInTheDocument();

    // Check icon is present
    expect(screen.getByText(/✓ Synced/i)).toBeInTheDocument();
  });

  it('renders out_of_sync status with yellow indicator', () => {
    render(<SyncStatusIndicator status="out_of_sync" />);

    // Check label text
    expect(screen.getByText(/Out of sync/i)).toBeInTheDocument();

    // Check icon is present
    expect(screen.getByText(/! Out of sync/i)).toBeInTheDocument();
  });

  it('renders conflicts status with red indicator', () => {
    render(<SyncStatusIndicator status="conflicts" />);

    // Check label text
    expect(screen.getByText(/Conflicts/i)).toBeInTheDocument();

    // Check icon is present
    expect(screen.getByText(/✗ Conflicts/i)).toBeInTheDocument();
  });

  it('renders not_configured status with gray indicator', () => {
    render(<SyncStatusIndicator status="not_configured" />);

    // Check label text
    expect(screen.getByText(/Not configured/i)).toBeInTheDocument();

    // Check icon is present
    expect(screen.getByText(/○ Not configured/i)).toBeInTheDocument();
  });

  it('applies correct CSS classes for synced status', () => {
    const { container } = render(<SyncStatusIndicator status="synced" />);

    // Find the color indicator span (first span with rounded-full class)
    const colorIndicator = container.querySelector('.bg-green-500');
    expect(colorIndicator).toBeInTheDocument();
    expect(colorIndicator).toHaveClass('rounded-full', 'h-3', 'w-3');
  });

  it('applies correct CSS classes for out_of_sync status', () => {
    const { container } = render(<SyncStatusIndicator status="out_of_sync" />);

    const colorIndicator = container.querySelector('.bg-yellow-500');
    expect(colorIndicator).toBeInTheDocument();
  });

  it('applies correct CSS classes for conflicts status', () => {
    const { container } = render(<SyncStatusIndicator status="conflicts" />);

    const colorIndicator = container.querySelector('.bg-red-500');
    expect(colorIndicator).toBeInTheDocument();
  });

  it('applies correct CSS classes for not_configured status', () => {
    const { container } = render(
      <SyncStatusIndicator status="not_configured" />,
    );

    const colorIndicator = container.querySelector('.bg-gray-400');
    expect(colorIndicator).toBeInTheDocument();
  });

  it('renders with proper container structure', () => {
    const { container } = render(<SyncStatusIndicator status="synced" />);

    // Check main container has flex layout
    const mainContainer = container.querySelector('.flex.items-center.gap-2');
    expect(mainContainer).toBeInTheDocument();
  });

  it('color indicator has aria-hidden attribute', () => {
    const { container } = render(<SyncStatusIndicator status="synced" />);

    const colorIndicator = container.querySelector('[aria-hidden="true"]');
    expect(colorIndicator).toBeInTheDocument();
  });

  it('supports all valid SyncStatus values', () => {
    const statuses: SyncStatus[] = [
      'synced',
      'out_of_sync',
      'conflicts',
      'not_configured',
    ];

    for (const status of statuses) {
      const { unmount } = render(<SyncStatusIndicator status={status} />);
      // Should render without errors
      expect(screen.getByText(/.+/)).toBeInTheDocument();
      unmount();
    }
  });
});
