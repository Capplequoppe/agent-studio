import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { WorkItemStatus } from './work-item-status.js';

describe('WorkItemStatus', () => {
  describe('factory methods', () => {
    it('should create draft status', () => {
      const status = WorkItemStatus.draft();
      expect(status.value).toBe('draft');
      expect(status.isDraft).toBe(true);
    });

    it('should create ready status', () => {
      const status = WorkItemStatus.ready();
      expect(status.value).toBe('ready');
      expect(status.isReady).toBe(true);
    });

    it('should create in_progress status', () => {
      const status = WorkItemStatus.inProgress();
      expect(status.value).toBe('in_progress');
      expect(status.isInProgress).toBe(true);
    });

    it('should create completed status', () => {
      const status = WorkItemStatus.completed();
      expect(status.value).toBe('completed');
      expect(status.isCompleted).toBe(true);
      expect(status.isTerminal).toBe(true);
    });

    it('should create failed status', () => {
      const status = WorkItemStatus.failed();
      expect(status.value).toBe('failed');
      expect(status.isFailed).toBe(true);
      expect(status.isTerminal).toBe(true);
    });

    it('should create blocked status', () => {
      const status = WorkItemStatus.blocked();
      expect(status.value).toBe('blocked');
      expect(status.isBlocked).toBe(true);
    });

    it('should create cancelled status', () => {
      const status = WorkItemStatus.cancelled();
      expect(status.value).toBe('cancelled');
      expect(status.isCancelled).toBe(true);
      expect(status.isTerminal).toBe(true);
    });
  });

  describe('create', () => {
    it('should create from valid string', () => {
      const result = WorkItemStatus.create('ready');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isReady).toBe(true);
      }
    });

    it('should reject invalid status', () => {
      const result = WorkItemStatus.create('invalid');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('transition guards', () => {
    it('should allow start from ready', () => {
      expect(WorkItemStatus.ready().canStart).toBe(true);
    });

    it('should not allow start from draft', () => {
      expect(WorkItemStatus.draft().canStart).toBe(false);
    });

    it('should allow complete from in_progress', () => {
      expect(WorkItemStatus.inProgress().canComplete).toBe(true);
    });

    it('should allow fail from in_progress', () => {
      expect(WorkItemStatus.inProgress().canFail).toBe(true);
    });

    it('should not allow fail from non-in_progress', () => {
      expect(WorkItemStatus.draft().canFail).toBe(false);
      expect(WorkItemStatus.ready().canFail).toBe(false);
      expect(WorkItemStatus.completed().canFail).toBe(false);
    });

    it('should allow cancel from non-terminal', () => {
      expect(WorkItemStatus.draft().canCancel).toBe(true);
      expect(WorkItemStatus.ready().canCancel).toBe(true);
      expect(WorkItemStatus.inProgress().canCancel).toBe(true);
    });

    it('should not allow cancel from terminal', () => {
      expect(WorkItemStatus.completed().canCancel).toBe(false);
      expect(WorkItemStatus.failed().canCancel).toBe(false);
      expect(WorkItemStatus.cancelled().canCancel).toBe(false);
    });

    it('should allow block from draft or ready', () => {
      expect(WorkItemStatus.draft().canBlock).toBe(true);
      expect(WorkItemStatus.ready().canBlock).toBe(true);
    });

    it('should not allow block from in_progress', () => {
      expect(WorkItemStatus.inProgress().canBlock).toBe(false);
    });

    it('should allow unblock from blocked', () => {
      expect(WorkItemStatus.blocked().canUnblock).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for same status', () => {
      const s1 = WorkItemStatus.ready();
      const s2 = WorkItemStatus.ready();
      expect(s1.equals(s2)).toBe(true);
    });

    it('should return false for different status', () => {
      const s1 = WorkItemStatus.ready();
      const s2 = WorkItemStatus.draft();
      expect(s1.equals(s2)).toBe(false);
    });
  });
});
