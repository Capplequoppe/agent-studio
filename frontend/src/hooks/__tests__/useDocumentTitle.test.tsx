import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useDocumentTitle } from '../useDocumentTitle';

describe('useDocumentTitle', () => {
  const originalTitle = document.title;

  beforeEach(() => {
    document.title = 'Original Title';
  });

  afterEach(() => {
    document.title = originalTitle;
  });

  it('updates document title with app suffix', () => {
    renderHook(() => useDocumentTitle('Plans'));
    expect(document.title).toBe('Plans - Agent Studio');
  });

  it('restores previous title on unmount', () => {
    document.title = 'Previous Title';

    const { unmount } = renderHook(() => useDocumentTitle('Plans'));
    expect(document.title).toBe('Plans - Agent Studio');

    unmount();
    expect(document.title).toBe('Previous Title');
  });

  it('updates title when prop changes', () => {
    const { rerender } = renderHook(
      ({ title }: { title: string }) => useDocumentTitle(title),
      {
        initialProps: { title: 'Plans' },
      },
    );

    expect(document.title).toBe('Plans - Agent Studio');

    rerender({ title: 'Dashboard' });
    expect(document.title).toBe('Dashboard - Agent Studio');
  });

  it('handles empty string title', () => {
    renderHook(() => useDocumentTitle(''));
    expect(document.title).toBe('Agent Studio');
  });
});
