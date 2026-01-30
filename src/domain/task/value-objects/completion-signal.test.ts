import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CompletionSignal } from './completion-signal.js';
import { CompletionSignalType } from './completion-signal-type.js';

describe('CompletionSignal', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-01-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('create', () => {
    it('should create a completion signal with defaults', () => {
      const type = CompletionSignalType.streamEnd();
      const signal = CompletionSignal.create(
        type,
        'Task completed',
        'test_strategy',
      );

      expect(signal.type).toBe(type);
      expect(signal.typeValue).toBe('stream_end');
      expect(signal.content).toBe('Task completed');
      expect(signal.strategyName).toBe('test_strategy');
      expect(signal.detectedAt).toEqual(new Date('2024-01-15T12:00:00Z'));
    });

    it('should create a completion signal with custom detectedAt', () => {
      const type = CompletionSignalType.resultMessage();
      const customDate = new Date('2024-01-10T08:00:00Z');
      const signal = CompletionSignal.create(
        type,
        'Result content',
        'result_strategy',
        customDate,
      );

      expect(signal.detectedAt).toEqual(customDate);
    });
  });

  describe('isSuccess', () => {
    it('should be true for stream_end', () => {
      const signal = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content',
        'strategy',
      );
      expect(signal.isSuccess).toBe(true);
      expect(signal.isFailure).toBe(false);
    });

    it('should be true for result_message', () => {
      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'content',
        'strategy',
      );
      expect(signal.isSuccess).toBe(true);
      expect(signal.isFailure).toBe(false);
    });
  });

  describe('isFailure', () => {
    it('should be true for error', () => {
      const signal = CompletionSignal.create(
        CompletionSignalType.error(),
        'Error message',
        'error_strategy',
      );
      expect(signal.isFailure).toBe(true);
      expect(signal.isSuccess).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return formatted string representation', () => {
      const signal = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content',
        'my_strategy',
      );
      expect(signal.toString()).toBe(
        'CompletionSignal(stream_end, strategy=my_strategy)',
      );
    });
  });

  describe('equals', () => {
    it('should be equal for same properties', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const signalA = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content',
        'strategy',
        date,
      );
      const signalB = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content',
        'strategy',
        date,
      );
      expect(signalA.equals(signalB)).toBe(true);
    });

    it('should not be equal for different content', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const signalA = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content A',
        'strategy',
        date,
      );
      const signalB = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'content B',
        'strategy',
        date,
      );
      expect(signalA.equals(signalB)).toBe(false);
    });
  });
});
