/**
 * Tests for ConflictDiff component
 *
 * Covers:
 * - Side-by-side layout rendering
 * - Local and remote value display
 * - Responsive grid layout
 * - Color-coded backgrounds
 * - Pre-formatted text with word wrapping
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConflictDiff } from '../ConflictDiff';

describe('ConflictDiff', () => {
  it('renders local and remote values', () => {
    render(
      <ConflictDiff localValue="Local Version" remoteValue="Remote Version" />,
    );

    expect(screen.getByText('Local Changes')).toBeInTheDocument();
    expect(screen.getByText('Remote Changes')).toBeInTheDocument();
    expect(screen.getByText('Local Version')).toBeInTheDocument();
    expect(screen.getByText('Remote Version')).toBeInTheDocument();
  });

  it('renders multi-line text correctly', () => {
    const localValue = 'Line 1\nLine 2\nLine 3';
    const remoteValue = 'Line A\nLine B\nLine C';

    const { container } = render(
      <ConflictDiff localValue={localValue} remoteValue={remoteValue} />,
    );

    // Check that pre elements contain the text (they preserve newlines)
    const preElements = container.querySelectorAll('pre');
    expect(preElements).toHaveLength(2);

    const localPre = preElements[0];
    const remotePre = preElements[1];

    expect(localPre?.textContent).toBe(localValue);
    expect(remotePre?.textContent).toBe(remoteValue);
  });

  it('renders long text with word wrapping', () => {
    const longText =
      'This is a very long piece of text that should wrap correctly within the container without overflowing or causing horizontal scrolling issues.';

    render(<ConflictDiff localValue={longText} remoteValue={longText} />);

    // Both values should be present
    const texts = screen.getAllByText(longText);
    expect(texts).toHaveLength(2);
  });

  it('applies correct color coding to local changes (blue)', () => {
    const { container } = render(
      <ConflictDiff localValue="Local" remoteValue="Remote" />,
    );

    // Find the local value container
    const localContainer = container.querySelector('.bg-blue-50');
    expect(localContainer).toBeInTheDocument();
    expect(localContainer).toHaveClass('border-blue-300');
  });

  it('applies correct color coding to remote changes (green)', () => {
    const { container } = render(
      <ConflictDiff localValue="Local" remoteValue="Remote" />,
    );

    // Find the remote value container
    const remoteContainer = container.querySelector('.bg-green-50');
    expect(remoteContainer).toBeInTheDocument();
    expect(remoteContainer).toHaveClass('border-green-300');
  });

  it('uses responsive grid layout', () => {
    const { container } = render(
      <ConflictDiff localValue="Local" remoteValue="Remote" />,
    );

    // Check for responsive grid classes
    const grid = container.querySelector('.grid-cols-1.md\\:grid-cols-2');
    expect(grid).toBeInTheDocument();
  });

  it('handles empty values', () => {
    render(<ConflictDiff localValue="" remoteValue="" />);

    expect(screen.getByText('Local Changes')).toBeInTheDocument();
    expect(screen.getByText('Remote Changes')).toBeInTheDocument();
  });

  it('preserves whitespace in pre-formatted text', () => {
    const textWithSpaces = '  Indented text\n    More indented';

    const { container } = render(
      <ConflictDiff localValue={textWithSpaces} remoteValue={textWithSpaces} />,
    );

    // Check for pre elements with whitespace preservation
    const preElements = container.querySelectorAll('pre.whitespace-pre-wrap');
    expect(preElements).toHaveLength(2);
  });
});
