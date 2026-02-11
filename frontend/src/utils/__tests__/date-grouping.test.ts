import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { groupByDate } from '../date-grouping';

describe('groupByDate', () => {
  beforeEach(() => {
    // Set fixed date: Feb 11, 2026 12:00:00
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-02-11T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  interface TestItem {
    id: string;
    timestamp: Date;
  }

  it('groups items into Today', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-11T10:00:00Z') },
      { id: '2', timestamp: new Date('2026-02-11T08:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Today).toHaveLength(2);
    expect(result.Today?.[0]?.id).toBe('1');
    expect(result.Today?.[1]?.id).toBe('2');
    expect(result.Yesterday).toBeUndefined();
  });

  it('groups items into Yesterday', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-10T10:00:00Z') },
      { id: '2', timestamp: new Date('2026-02-10T22:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Yesterday).toHaveLength(2);
    expect(result.Yesterday?.[0]?.id).toBe('1');
    expect(result.Yesterday?.[1]?.id).toBe('2');
    expect(result.Today).toBeUndefined();
  });

  it('groups items into This Week (2-7 days ago)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-09T10:00:00Z') }, // 2 days ago
      { id: '2', timestamp: new Date('2026-02-05T10:00:00Z') }, // 6 days ago
      { id: '3', timestamp: new Date('2026-02-04T10:00:00Z') }, // 7 days ago
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result['This Week']).toHaveLength(3);
    expect(result['This Week']?.[0]?.id).toBe('1');
    expect(result['This Week']?.[1]?.id).toBe('2');
    expect(result['This Week']?.[2]?.id).toBe('3');
  });

  it('groups items into Earlier (8+ days ago)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-03T10:00:00Z') }, // 8 days ago
      { id: '2', timestamp: new Date('2026-01-01T10:00:00Z') }, // 41 days ago
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Earlier).toHaveLength(2);
    expect(result.Earlier?.[0]?.id).toBe('1');
    expect(result.Earlier?.[1]?.id).toBe('2');
  });

  it('groups items into all date buckets', () => {
    const items: TestItem[] = [
      { id: 'today', timestamp: new Date('2026-02-11T10:00:00Z') },
      { id: 'yesterday', timestamp: new Date('2026-02-10T10:00:00Z') },
      { id: 'week', timestamp: new Date('2026-02-06T10:00:00Z') },
      { id: 'earlier', timestamp: new Date('2026-01-01T10:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Today).toHaveLength(1);
    expect(result.Yesterday).toHaveLength(1);
    expect(result['This Week']).toHaveLength(1);
    expect(result.Earlier).toHaveLength(1);
    expect(result.Today?.[0]?.id).toBe('today');
    expect(result.Yesterday?.[0]?.id).toBe('yesterday');
    expect(result['This Week']?.[0]?.id).toBe('week');
    expect(result.Earlier?.[0]?.id).toBe('earlier');
  });

  it('removes empty groups', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-11T10:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Today).toHaveLength(1);
    expect(result.Yesterday).toBeUndefined();
    expect(result['This Week']).toBeUndefined();
    expect(result.Earlier).toBeUndefined();
  });

  it('handles empty array', () => {
    const items: TestItem[] = [];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(Object.keys(result)).toHaveLength(0);
  });

  it('uses custom timestamp extractor', () => {
    interface CustomItem {
      id: string;
      createdAt: Date;
    }

    const items: CustomItem[] = [
      { id: '1', createdAt: new Date('2026-02-11T10:00:00Z') },
      { id: '2', createdAt: new Date('2026-02-10T10:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.createdAt);

    expect(result.Today).toHaveLength(1);
    expect(result.Yesterday).toHaveLength(1);
  });

  it('handles midnight edge case (end of yesterday)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-10T12:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Yesterday).toHaveLength(1);
    expect(result.Today).toBeUndefined();
  });

  it('handles midnight edge case (start of today)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-11T00:00:00Z') },
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Today).toHaveLength(1);
    expect(result.Yesterday).toBeUndefined();
  });

  it('handles week boundary (exactly 7 days ago)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-04T10:00:00Z') }, // Exactly 7 days ago
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result['This Week']).toHaveLength(1);
    expect(result.Earlier).toBeUndefined();
  });

  it('handles week boundary (exactly 8 days ago)', () => {
    const items: TestItem[] = [
      { id: '1', timestamp: new Date('2026-02-03T10:00:00Z') }, // Exactly 8 days ago
    ];

    const result = groupByDate(items, (item) => item.timestamp);

    expect(result.Earlier).toHaveLength(1);
    expect(result['This Week']).toBeUndefined();
  });
});
