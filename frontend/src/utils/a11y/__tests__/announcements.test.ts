import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  announce,
  announceError,
  announceStatus,
  announceSuccess,
  cleanup,
} from '../announcements';

describe('announcements', () => {
  beforeEach(() => {
    // Clear document body before each test
    document.body.innerHTML = '';
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('creates live region on first announcement', () => {
    announceStatus('Loading...');

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion).toBeTruthy();
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
    expect(liveRegion).toHaveAttribute('aria-atomic', 'true');
  });

  it('announces polite message', () => {
    announce('Plan saved successfully', 'polite');

    // Fast-forward past initial timeout
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion?.textContent).toBe('Plan saved successfully');
  });

  it('announces assertive message', () => {
    announce('Error: Unable to save plan', 'assertive');

    // Fast-forward past initial timeout
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion).toHaveAttribute('aria-live', 'assertive');
    expect(liveRegion?.textContent).toBe('Error: Unable to save plan');
  });

  it('clears message after 1 second', () => {
    announceStatus('Loading...');

    // Fast-forward past initial timeout
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion?.textContent).toBe('Loading...');

    // Fast-forward past clear timeout
    vi.advanceTimersByTime(1000);
    expect(liveRegion?.textContent).toBe('');
  });

  it('reuses live region for multiple announcements', () => {
    announceStatus('Loading...');
    vi.advanceTimersByTime(100);

    const firstRegion = document.querySelector('[role="status"]');

    announceStatus('Loaded');
    vi.advanceTimersByTime(100);

    const secondRegion = document.querySelector('[role="status"]');

    // Should be the same element
    expect(firstRegion).toBe(secondRegion);
  });

  it('announceStatus uses polite priority', () => {
    announceStatus('Plans loaded');
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });

  it('announceError uses assertive priority', () => {
    announceError('Network error');
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion).toHaveAttribute('aria-live', 'assertive');
  });

  it('announceSuccess uses polite priority', () => {
    announceSuccess('Plan created');
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });

  it('cleanup removes live region', () => {
    announceStatus('Loading...');
    vi.advanceTimersByTime(100);

    expect(document.querySelector('[role="status"]')).toBeTruthy();

    cleanup();

    expect(document.querySelector('[role="status"]')).toBeNull();
  });

  it('applies screen reader only styles', () => {
    announceStatus('Loading...');
    vi.advanceTimersByTime(100);

    const liveRegion = document.querySelector('[role="status"]') as HTMLElement;
    expect(liveRegion.style.position).toBe('absolute');
    expect(liveRegion.style.width).toBe('1px');
    expect(liveRegion.style.height).toBe('1px');
  });
});
