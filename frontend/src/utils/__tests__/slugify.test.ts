/**
 * Slugify Utility Tests
 *
 * Test coverage:
 * - Basic slug generation
 * - Special character removal
 * - Space and underscore replacement
 * - Leading/trailing hyphen removal
 * - Edge cases
 */

import { describe, expect, it } from 'vitest';
import { slugify } from '../slugify';

describe('slugify', () => {
  it('should convert to lowercase', () => {
    expect(slugify('My Plan')).toBe('my-plan');
    expect(slugify('UPPERCASE')).toBe('uppercase');
    expect(slugify('MixedCase')).toBe('mixedcase');
  });

  it('should replace spaces with hyphens', () => {
    expect(slugify('my plan')).toBe('my-plan');
    expect(slugify('multiple word plan')).toBe('multiple-word-plan');
    expect(slugify('single')).toBe('single');
  });

  it('should replace underscores with hyphens', () => {
    expect(slugify('my_plan')).toBe('my-plan');
    expect(slugify('test___name')).toBe('test-name');
  });

  it('should remove special characters', () => {
    expect(slugify('Phase 1: Setup')).toBe('phase-1-setup');
    expect(slugify('Plan (v2)')).toBe('plan-v2');
    expect(slugify('Test @ Home')).toBe('test-home');
    expect(slugify('Feature #123')).toBe('feature-123');
  });

  it('should handle multiple consecutive spaces/hyphens', () => {
    expect(slugify('test   plan')).toBe('test-plan');
    expect(slugify('test---plan')).toBe('test-plan');
    expect(slugify('test _ - _ plan')).toBe('test-plan');
  });

  it('should remove leading/trailing hyphens', () => {
    expect(slugify('-my-plan-')).toBe('my-plan');
    expect(slugify('---test---')).toBe('test');
    expect(slugify(' leading space')).toBe('leading-space');
    expect(slugify('trailing space ')).toBe('trailing-space');
  });

  it('should handle edge cases', () => {
    expect(slugify('')).toBe('');
    expect(slugify('   ')).toBe('');
    expect(slugify('123')).toBe('123');
    expect(slugify('a')).toBe('a');
  });

  it('should handle real-world plan titles', () => {
    expect(slugify('Planning Bounded Context')).toBe(
      'planning-bounded-context',
    );
    expect(slugify('Phase 1: Foundation & Setup')).toBe(
      'phase-1-foundation-setup',
    );
    expect(slugify('Task 7.4: Markdown Export (REVISED)')).toBe(
      'task-74-markdown-export-revised',
    );
  });

  it('should preserve alphanumeric characters', () => {
    expect(slugify('abc123XYZ')).toBe('abc123xyz');
    expect(slugify('test-123')).toBe('test-123');
  });

  it('should handle unicode characters', () => {
    // Unicode characters should be removed (not in \w)
    expect(slugify('café')).toBe('caf');
    expect(slugify('测试')).toBe('');
  });
});
