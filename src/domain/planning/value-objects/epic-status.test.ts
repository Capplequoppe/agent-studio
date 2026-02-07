import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { EpicStatus } from './epic-status.js';

describe('EpicStatus', () => {
  describe('factory methods', () => {
    it('should create draft status', () => {
      const status = EpicStatus.draft();
      expect(status.value).toBe('draft');
      expect(status.isDraft).toBe(true);
    });

    it('should create active status', () => {
      const status = EpicStatus.active();
      expect(status.value).toBe('active');
      expect(status.isActive).toBe(true);
    });

    it('should create completed status', () => {
      const status = EpicStatus.completed();
      expect(status.value).toBe('completed');
      expect(status.isCompleted).toBe(true);
      expect(status.isTerminal).toBe(true);
    });

    it('should create cancelled status', () => {
      const status = EpicStatus.cancelled();
      expect(status.value).toBe('cancelled');
      expect(status.isCancelled).toBe(true);
      expect(status.isTerminal).toBe(true);
    });
  });

  describe('create', () => {
    it('should create from valid string', () => {
      const result = EpicStatus.create('active');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isActive).toBe(true);
      }
    });

    it('should reject invalid status', () => {
      const result = EpicStatus.create('invalid');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('transition guards', () => {
    it('should allow activate from draft', () => {
      expect(EpicStatus.draft().canActivate).toBe(true);
    });

    it('should not allow activate from active', () => {
      expect(EpicStatus.active().canActivate).toBe(false);
    });

    it('should allow complete from active', () => {
      expect(EpicStatus.active().canComplete).toBe(true);
    });

    it('should not allow complete from draft', () => {
      expect(EpicStatus.draft().canComplete).toBe(false);
    });

    it('should allow cancel from non-terminal', () => {
      expect(EpicStatus.draft().canCancel).toBe(true);
      expect(EpicStatus.active().canCancel).toBe(true);
    });

    it('should not allow cancel from terminal', () => {
      expect(EpicStatus.completed().canCancel).toBe(false);
      expect(EpicStatus.cancelled().canCancel).toBe(false);
    });
  });

  describe('equals', () => {
    it('should return true for same status', () => {
      expect(EpicStatus.active().equals(EpicStatus.active())).toBe(true);
    });

    it('should return false for different status', () => {
      expect(EpicStatus.active().equals(EpicStatus.draft())).toBe(false);
    });
  });
});
