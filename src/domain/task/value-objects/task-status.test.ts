import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { TaskStatus } from './task-status.js';

describe('TaskStatus', () => {
  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = TaskStatus.pending();
      expect(status.value).toBe('pending');
      expect(status.isPending).toBe(true);
      expect(status.isInProgress).toBe(false);
      expect(status.isCompleted).toBe(false);
      expect(status.isFailed).toBe(false);
      expect(status.isCancelled).toBe(false);
    });

    it('should create in_progress status', () => {
      const status = TaskStatus.inProgress();
      expect(status.value).toBe('in_progress');
      expect(status.isPending).toBe(false);
      expect(status.isInProgress).toBe(true);
      expect(status.isCompleted).toBe(false);
    });

    it('should create completed status', () => {
      const status = TaskStatus.completed();
      expect(status.value).toBe('completed');
      expect(status.isCompleted).toBe(true);
      expect(status.isTerminal).toBe(true);
    });

    it('should create failed status', () => {
      const status = TaskStatus.failed();
      expect(status.value).toBe('failed');
      expect(status.isFailed).toBe(true);
      expect(status.isTerminal).toBe(true);
    });

    it('should create cancelled status', () => {
      const status = TaskStatus.cancelled();
      expect(status.value).toBe('cancelled');
      expect(status.isCancelled).toBe(true);
      expect(status.isTerminal).toBe(true);
    });
  });

  describe('create', () => {
    it('should create valid status from string', () => {
      const result = TaskStatus.create('pending');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isPending).toBe(true);
      }
    });

    it('should reject invalid status string', () => {
      const result = TaskStatus.create('invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });
  });

  describe('state transition checks', () => {
    it('pending status can start', () => {
      const status = TaskStatus.pending();
      expect(status.canStart).toBe(true);
      expect(status.canCancel).toBe(true);
      expect(status.canComplete).toBe(false);
      expect(status.canFail).toBe(false);
    });

    it('in_progress status cannot start', () => {
      const status = TaskStatus.inProgress();
      expect(status.canStart).toBe(false);
      expect(status.canCancel).toBe(true);
      expect(status.canComplete).toBe(true);
      expect(status.canFail).toBe(true);
    });

    it('completed status cannot transition', () => {
      const status = TaskStatus.completed();
      expect(status.canStart).toBe(false);
      expect(status.canCancel).toBe(false);
      expect(status.canComplete).toBe(false);
      expect(status.canFail).toBe(false);
    });

    it('failed status cannot transition', () => {
      const status = TaskStatus.failed();
      expect(status.canStart).toBe(false);
      expect(status.canCancel).toBe(false);
      expect(status.canComplete).toBe(false);
      expect(status.canFail).toBe(false);
    });

    it('cancelled status cannot transition', () => {
      const status = TaskStatus.cancelled();
      expect(status.canStart).toBe(false);
      expect(status.canCancel).toBe(false);
      expect(status.canComplete).toBe(false);
      expect(status.canFail).toBe(false);
    });
  });

  describe('isTerminal', () => {
    it('pending is not terminal', () => {
      expect(TaskStatus.pending().isTerminal).toBe(false);
    });

    it('in_progress is not terminal', () => {
      expect(TaskStatus.inProgress().isTerminal).toBe(false);
    });

    it('completed is terminal', () => {
      expect(TaskStatus.completed().isTerminal).toBe(true);
    });

    it('failed is terminal', () => {
      expect(TaskStatus.failed().isTerminal).toBe(true);
    });

    it('cancelled is terminal', () => {
      expect(TaskStatus.cancelled().isTerminal).toBe(true);
    });
  });

  describe('toString', () => {
    it('should return the status value', () => {
      expect(TaskStatus.pending().toString()).toBe('pending');
      expect(TaskStatus.inProgress().toString()).toBe('in_progress');
      expect(TaskStatus.completed().toString()).toBe('completed');
      expect(TaskStatus.failed().toString()).toBe('failed');
      expect(TaskStatus.cancelled().toString()).toBe('cancelled');
    });
  });
});
