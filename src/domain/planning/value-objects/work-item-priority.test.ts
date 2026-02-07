import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { WorkItemPriority } from './work-item-priority.js';

describe('WorkItemPriority', () => {
  describe('factory methods', () => {
    it('should create low priority', () => {
      const p = WorkItemPriority.low();
      expect(p.value).toBe('low');
      expect(p.isLow).toBe(true);
    });

    it('should create medium priority', () => {
      const p = WorkItemPriority.medium();
      expect(p.value).toBe('medium');
      expect(p.isMedium).toBe(true);
    });

    it('should create high priority', () => {
      const p = WorkItemPriority.high();
      expect(p.value).toBe('high');
      expect(p.isHigh).toBe(true);
    });

    it('should create critical priority', () => {
      const p = WorkItemPriority.critical();
      expect(p.value).toBe('critical');
      expect(p.isCritical).toBe(true);
    });

    it('should default to medium', () => {
      const p = WorkItemPriority.default();
      expect(p.isMedium).toBe(true);
    });
  });

  describe('create', () => {
    it('should create from valid string', () => {
      const result = WorkItemPriority.create('high');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isHigh).toBe(true);
      }
    });

    it('should reject invalid priority', () => {
      const result = WorkItemPriority.create('urgent');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for same priority', () => {
      expect(WorkItemPriority.high().equals(WorkItemPriority.high())).toBe(
        true,
      );
    });

    it('should return false for different priority', () => {
      expect(WorkItemPriority.high().equals(WorkItemPriority.low())).toBe(
        false,
      );
    });
  });
});
