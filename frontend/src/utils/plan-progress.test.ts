import { describe, expect, it } from 'vitest';
import { calculatePlanProgress, getProgressColor } from './plan-progress';

describe('calculatePlanProgress', () => {
  it('returns 0 when total count is 0', () => {
    expect(calculatePlanProgress(0, 0)).toBe(0);
  });

  it('returns 0 when completed count is negative', () => {
    expect(calculatePlanProgress(-5, 10)).toBe(0);
  });

  it('returns 0 when total count is negative', () => {
    expect(calculatePlanProgress(5, -10)).toBe(0);
  });

  it('returns 100 when completed exceeds total', () => {
    expect(calculatePlanProgress(15, 10)).toBe(100);
  });

  it('calculates percentage correctly', () => {
    expect(calculatePlanProgress(5, 10)).toBe(50);
    expect(calculatePlanProgress(1, 3)).toBe(33); // Rounds down
    expect(calculatePlanProgress(2, 3)).toBe(67); // Rounds up
    expect(calculatePlanProgress(10, 10)).toBe(100);
  });

  it('rounds to nearest integer', () => {
    expect(calculatePlanProgress(1, 6)).toBe(17); // 16.67 → 17
    expect(calculatePlanProgress(1, 7)).toBe(14); // 14.29 → 14
    expect(calculatePlanProgress(5, 7)).toBe(71); // 71.43 → 71
  });

  it('handles large numbers', () => {
    expect(calculatePlanProgress(999, 1000)).toBe(100); // 99.9 → 100
    expect(calculatePlanProgress(1, 1000)).toBe(0); // 0.1 → 0
  });
});

describe('getProgressColor', () => {
  it('returns green for high progress (>=67%)', () => {
    expect(getProgressColor(67)).toBe('bg-green-500');
    expect(getProgressColor(75)).toBe('bg-green-500');
    expect(getProgressColor(100)).toBe('bg-green-500');
  });

  it('returns yellow for medium progress (34-66%)', () => {
    expect(getProgressColor(34)).toBe('bg-yellow-500');
    expect(getProgressColor(50)).toBe('bg-yellow-500');
    expect(getProgressColor(66)).toBe('bg-yellow-500');
  });

  it('returns red for low progress (0-33%)', () => {
    expect(getProgressColor(0)).toBe('bg-red-500');
    expect(getProgressColor(10)).toBe('bg-red-500');
    expect(getProgressColor(33)).toBe('bg-red-500');
  });

  it('handles boundary values correctly', () => {
    expect(getProgressColor(33)).toBe('bg-red-500');
    expect(getProgressColor(34)).toBe('bg-yellow-500');
    expect(getProgressColor(66)).toBe('bg-yellow-500');
    expect(getProgressColor(67)).toBe('bg-green-500');
  });
});
