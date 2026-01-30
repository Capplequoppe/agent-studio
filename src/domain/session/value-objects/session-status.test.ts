import { describe, expect, it } from 'vitest';
import { SessionStatus } from './session-status.js';

describe('SessionStatus', () => {
  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = SessionStatus.pending();
      expect(status.value).toBe('pending');
      expect(status.isPending).toBe(true);
      expect(status.isRunning).toBe(false);
      expect(status.isStopped).toBe(false);
      expect(status.isError).toBe(false);
      expect(status.errorMessage).toBeUndefined();
    });

    it('should create running status', () => {
      const status = SessionStatus.running();
      expect(status.value).toBe('running');
      expect(status.isPending).toBe(false);
      expect(status.isRunning).toBe(true);
      expect(status.isStopped).toBe(false);
      expect(status.isError).toBe(false);
    });

    it('should create stopped status', () => {
      const status = SessionStatus.stopped();
      expect(status.value).toBe('stopped');
      expect(status.isPending).toBe(false);
      expect(status.isRunning).toBe(false);
      expect(status.isStopped).toBe(true);
      expect(status.isError).toBe(false);
    });

    it('should create error status with message', () => {
      const status = SessionStatus.error('Something went wrong');
      expect(status.value).toBe('error');
      expect(status.isPending).toBe(false);
      expect(status.isRunning).toBe(false);
      expect(status.isStopped).toBe(false);
      expect(status.isError).toBe(true);
      expect(status.errorMessage).toBe('Something went wrong');
    });
  });

  describe('isActive', () => {
    it('should return true for pending status', () => {
      const status = SessionStatus.pending();
      expect(status.isActive).toBe(true);
    });

    it('should return true for running status', () => {
      const status = SessionStatus.running();
      expect(status.isActive).toBe(true);
    });

    it('should return false for stopped status', () => {
      const status = SessionStatus.stopped();
      expect(status.isActive).toBe(false);
    });

    it('should return false for error status', () => {
      const status = SessionStatus.error('error');
      expect(status.isActive).toBe(false);
    });
  });

  describe('fromString', () => {
    it('should create from valid status string', () => {
      const status = SessionStatus.fromString('running');
      expect(status.value).toBe('running');
    });

    it('should throw for invalid status string', () => {
      expect(() => SessionStatus.fromString('invalid')).toThrow(
        'Invalid session status: invalid',
      );
    });
  });

  describe('equals', () => {
    it('should return true for same status', () => {
      const status1 = SessionStatus.running();
      const status2 = SessionStatus.running();
      expect(status1.equals(status2)).toBe(true);
    });

    it('should return false for different status', () => {
      const status1 = SessionStatus.running();
      const status2 = SessionStatus.stopped();
      expect(status1.equals(status2)).toBe(false);
    });
  });
});
