import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { CompletionSignalType } from './completion-signal-type.js';

describe('CompletionSignalType', () => {
  describe('factory methods', () => {
    it('should create stream_end signal type', () => {
      const signalType = CompletionSignalType.streamEnd();
      expect(signalType.value).toBe('stream_end');
      expect(signalType.isStreamEnd).toBe(true);
      expect(signalType.isResultMessage).toBe(false);
      expect(signalType.isError).toBe(false);
    });

    it('should create result_message signal type', () => {
      const signalType = CompletionSignalType.resultMessage();
      expect(signalType.value).toBe('result_message');
      expect(signalType.isStreamEnd).toBe(false);
      expect(signalType.isResultMessage).toBe(true);
      expect(signalType.isError).toBe(false);
    });

    it('should create error signal type', () => {
      const signalType = CompletionSignalType.error();
      expect(signalType.value).toBe('error');
      expect(signalType.isStreamEnd).toBe(false);
      expect(signalType.isResultMessage).toBe(false);
      expect(signalType.isError).toBe(true);
    });
  });

  describe('isSuccess', () => {
    it('stream_end is success', () => {
      expect(CompletionSignalType.streamEnd().isSuccess).toBe(true);
    });

    it('result_message is success', () => {
      expect(CompletionSignalType.resultMessage().isSuccess).toBe(true);
    });

    it('error is not success', () => {
      expect(CompletionSignalType.error().isSuccess).toBe(false);
    });
  });

  describe('isFailure', () => {
    it('stream_end is not failure', () => {
      expect(CompletionSignalType.streamEnd().isFailure).toBe(false);
    });

    it('result_message is not failure', () => {
      expect(CompletionSignalType.resultMessage().isFailure).toBe(false);
    });

    it('error is failure', () => {
      expect(CompletionSignalType.error().isFailure).toBe(true);
    });
  });

  describe('create', () => {
    it('should create valid signal type from string', () => {
      const result = CompletionSignalType.create('stream_end');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isStreamEnd).toBe(true);
      }
    });

    it('should create result_message from string', () => {
      const result = CompletionSignalType.create('result_message');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isResultMessage).toBe(true);
      }
    });

    it('should create error from string', () => {
      const result = CompletionSignalType.create('error');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isError).toBe(true);
      }
    });

    it('should reject invalid signal type string', () => {
      const result = CompletionSignalType.create('invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });
  });

  describe('toString', () => {
    it('should return the signal type value', () => {
      expect(CompletionSignalType.streamEnd().toString()).toBe('stream_end');
      expect(CompletionSignalType.resultMessage().toString()).toBe(
        'result_message',
      );
      expect(CompletionSignalType.error().toString()).toBe('error');
    });
  });

  describe('equals', () => {
    it('same signal types should be equal', () => {
      const a = CompletionSignalType.streamEnd();
      const b = CompletionSignalType.streamEnd();
      expect(a.equals(b)).toBe(true);
    });

    it('different signal types should not be equal', () => {
      const a = CompletionSignalType.streamEnd();
      const b = CompletionSignalType.error();
      expect(a.equals(b)).toBe(false);
    });
  });
});
