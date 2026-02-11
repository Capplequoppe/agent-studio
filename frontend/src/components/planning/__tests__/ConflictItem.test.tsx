/**
 * Tests for ConflictItem component
 *
 * Covers:
 * - Conflict display (entity type, title, field)
 * - Expand/collapse functionality
 * - Diff view when expanded
 * - Resolution radio buttons
 * - Resolution change callback
 * - Keyboard accessibility
 */

import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SyncConflict } from '../../../api/types/sync';
import { ConflictItem } from '../ConflictItem';

describe('ConflictItem', () => {
  const mockConflict: SyncConflict = {
    entityType: 'epic',
    entityId: 'epic-123',
    entityTitle: 'Authentication Epic',
    field: 'title',
    localValue: 'Auth Epic v1',
    remoteValue: 'Auth Epic v2',
  };

  it('renders conflict summary (collapsed by default)', () => {
    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Epic:')).toBeInTheDocument();
    expect(screen.getByText('Authentication Epic')).toBeInTheDocument();
    expect(screen.getByText('(Title changed)')).toBeInTheDocument();
    expect(screen.getByLabelText('Expand')).toBeInTheDocument();
  });

  it('formats entity type correctly for work items', () => {
    const workItemConflict: SyncConflict = {
      ...mockConflict,
      entityType: 'work_item',
      entityTitle: 'Login Feature',
    };

    render(
      <ConflictItem
        conflict={workItemConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    expect(screen.getByText('Work Item:')).toBeInTheDocument();
    expect(screen.getByText('Login Feature')).toBeInTheDocument();
  });

  it('expands to show diff view when clicked', async () => {
    const user = userEvent.setup();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    // Initially collapsed
    expect(screen.queryByText('Local Changes')).not.toBeInTheDocument();

    // Click to expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Now expanded
    expect(screen.getByText('Local Changes')).toBeInTheDocument();
    expect(screen.getByText('Remote Changes')).toBeInTheDocument();
    expect(screen.getByText('Auth Epic v1')).toBeInTheDocument();
    expect(screen.getByText('Auth Epic v2')).toBeInTheDocument();
    expect(screen.getByLabelText('Collapse')).toBeInTheDocument();
  });

  it('collapses when clicked again', async () => {
    const user = userEvent.setup();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });

    // Expand
    await user.click(expandButton);
    expect(screen.getByText('Local Changes')).toBeInTheDocument();

    // Collapse
    await user.click(expandButton);
    expect(screen.queryByText('Local Changes')).not.toBeInTheDocument();
  });

  it('shows resolution radio buttons when expanded', async () => {
    const user = userEvent.setup();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Check for radio buttons
    expect(screen.getByLabelText('Keep Local')).toBeInTheDocument();
    expect(screen.getByLabelText('Use Remote')).toBeInTheDocument();
  });

  it('calls onResolutionChange when Keep Local is selected', async () => {
    const user = userEvent.setup();
    const onResolutionChange = vi.fn();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={onResolutionChange}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Select Keep Local
    const localRadio = screen.getByLabelText('Keep Local');
    await user.click(localRadio);

    expect(onResolutionChange).toHaveBeenCalledWith('local');
  });

  it('calls onResolutionChange when Use Remote is selected', async () => {
    const user = userEvent.setup();
    const onResolutionChange = vi.fn();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={onResolutionChange}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Select Use Remote
    const remoteRadio = screen.getByLabelText('Use Remote');
    await user.click(remoteRadio);

    expect(onResolutionChange).toHaveBeenCalledWith('remote');
  });

  it('displays selected resolution (local)', async () => {
    const user = userEvent.setup();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution="local"
        onResolutionChange={vi.fn()}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Check that local is selected
    const localRadio = screen.getByLabelText('Keep Local') as HTMLInputElement;
    expect(localRadio.checked).toBe(true);

    const remoteRadio = screen.getByLabelText('Use Remote') as HTMLInputElement;
    expect(remoteRadio.checked).toBe(false);
  });

  it('displays selected resolution (remote)', async () => {
    const user = userEvent.setup();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution="remote"
        onResolutionChange={vi.fn()}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    await user.click(expandButton);

    // Check that remote is selected
    const remoteRadio = screen.getByLabelText('Use Remote') as HTMLInputElement;
    expect(remoteRadio.checked).toBe(true);

    const localRadio = screen.getByLabelText('Keep Local') as HTMLInputElement;
    expect(localRadio.checked).toBe(false);
  });

  it('formats field names correctly', () => {
    const statusConflict: SyncConflict = {
      ...mockConflict,
      field: 'status',
    };

    render(
      <ConflictItem
        conflict={statusConflict}
        resolution={undefined}
        onResolutionChange={vi.fn()}
      />,
    );

    expect(screen.getByText('(Status changed)')).toBeInTheDocument();
  });

  it('handles keyboard navigation', async () => {
    const onResolutionChange = vi.fn();

    render(
      <ConflictItem
        conflict={mockConflict}
        resolution={undefined}
        onResolutionChange={onResolutionChange}
      />,
    );

    // Expand
    const expandButton = screen.getByRole('button', {
      name: /Authentication Epic/,
    });
    const user = userEvent.setup();
    await user.click(expandButton);

    // Tab to radio buttons and select with Space
    const localRadio = screen.getByLabelText('Keep Local');
    localRadio.focus();
    await user.keyboard('[Space]');

    expect(onResolutionChange).toHaveBeenCalledWith('local');
  });
});
