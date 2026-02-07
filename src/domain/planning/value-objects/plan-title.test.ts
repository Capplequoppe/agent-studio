import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { PlanTitle } from './plan-title.js';

describe('PlanTitle', () => {
  describe('create', () => {
    it('should create from valid string', () => {
      const result = PlanTitle.create('My Execution Plan');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('My Execution Plan');
      }
    });

    it('should trim whitespace', () => {
      const result = PlanTitle.create('  My Plan  ');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('My Plan');
      }
    });

    it('should reject empty string', () => {
      const result = PlanTitle.create('');
      expect(isErr(result)).toBe(true);
    });

    it('should reject whitespace-only string', () => {
      const result = PlanTitle.create('   ');
      expect(isErr(result)).toBe(true);
    });

    it('should reject string exceeding max length', () => {
      const result = PlanTitle.create('a'.repeat(201));
      expect(isErr(result)).toBe(true);
    });

    it('should accept string at max length', () => {
      const result = PlanTitle.create('a'.repeat(200));
      expect(isOk(result)).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for same title', () => {
      const r1 = PlanTitle.create('Test');
      const r2 = PlanTitle.create('Test');
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(true);
      }
    });

    it('should return false for different titles', () => {
      const r1 = PlanTitle.create('Test A');
      const r2 = PlanTitle.create('Test B');
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(false);
      }
    });
  });
});
