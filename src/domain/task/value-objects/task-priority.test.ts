import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { TaskPriority } from './task-priority.js';

describe('TaskPriority', () => {
  describe('create', () => {
    it('should create valid priority within range', () => {
      const result = TaskPriority.create(5);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(5);
      }
    });

    it('should create minimum priority', () => {
      const result = TaskPriority.create(1);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(1);
      }
    });

    it('should create maximum priority', () => {
      const result = TaskPriority.create(10);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(10);
      }
    });

    it('should reject priority below minimum', () => {
      const result = TaskPriority.create(0);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should reject priority above maximum', () => {
      const result = TaskPriority.create(11);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });
  });

  describe('factory methods', () => {
    it('should create default priority of 5', () => {
      const priority = TaskPriority.default();
      expect(priority.value).toBe(5);
    });

    it('should create high priority of 10', () => {
      const priority = TaskPriority.high();
      expect(priority.value).toBe(10);
    });

    it('should create low priority of 1', () => {
      const priority = TaskPriority.low();
      expect(priority.value).toBe(1);
    });
  });

  describe('priority level checks', () => {
    it('should identify high priority (8-10)', () => {
      const result8 = TaskPriority.create(8);
      expect(isOk(result8)).toBe(true);
      if (isOk(result8)) {
        expect(result8.value.isHighPriority).toBe(true);
      }

      const result9 = TaskPriority.create(9);
      expect(isOk(result9)).toBe(true);
      if (isOk(result9)) {
        expect(result9.value.isHighPriority).toBe(true);
      }

      const result10 = TaskPriority.create(10);
      expect(isOk(result10)).toBe(true);
      if (isOk(result10)) {
        expect(result10.value.isHighPriority).toBe(true);
      }
    });

    it('should not identify medium priority as high', () => {
      const result7 = TaskPriority.create(7);
      expect(isOk(result7)).toBe(true);
      if (isOk(result7)) {
        expect(result7.value.isHighPriority).toBe(false);
      }

      const result5 = TaskPriority.create(5);
      expect(isOk(result5)).toBe(true);
      if (isOk(result5)) {
        expect(result5.value.isHighPriority).toBe(false);
      }
    });

    it('should identify low priority (1-3)', () => {
      const result1 = TaskPriority.create(1);
      expect(isOk(result1)).toBe(true);
      if (isOk(result1)) {
        expect(result1.value.isLowPriority).toBe(true);
      }

      const result2 = TaskPriority.create(2);
      expect(isOk(result2)).toBe(true);
      if (isOk(result2)) {
        expect(result2.value.isLowPriority).toBe(true);
      }

      const result3 = TaskPriority.create(3);
      expect(isOk(result3)).toBe(true);
      if (isOk(result3)) {
        expect(result3.value.isLowPriority).toBe(true);
      }
    });

    it('should not identify medium priority as low', () => {
      const result4 = TaskPriority.create(4);
      expect(isOk(result4)).toBe(true);
      if (isOk(result4)) {
        expect(result4.value.isLowPriority).toBe(false);
      }

      const result5 = TaskPriority.create(5);
      expect(isOk(result5)).toBe(true);
      if (isOk(result5)) {
        expect(result5.value.isLowPriority).toBe(false);
      }
    });
  });

  describe('toString', () => {
    it('should return string representation of value', () => {
      const priority = TaskPriority.default();
      expect(priority.toString()).toBe('5');
    });
  });
});
