import { describe, expect, it } from 'vitest';
import type { SessionMessage } from '../../../application/session/session.service.js';
import type { CompletionDetectionContext } from '../../../application/task/completion-strategy.js';
import { ErrorCompletionStrategy } from './error-completion.strategy.js';

describe('ErrorCompletionStrategy', () => {
  const strategy = new ErrorCompletionStrategy();

  const createMessage = (
    type: SessionMessage['type'],
    content: string,
  ): SessionMessage => ({
    type,
    content,
    uuid: 'test-uuid',
    sessionId: 'session-1',
    raw: null,
  });

  const createContext = (
    message: SessionMessage,
    isStreamEnd = false,
  ): CompletionDetectionContext => ({
    sessionId: 'session-1',
    message,
    isStreamEnd,
    messageHistory: [message],
  });

  it('should have the correct name', () => {
    expect(strategy.name).toBe('error');
  });

  describe('detect', () => {
    it('should return signal for error message', () => {
      const message = createMessage('error', 'Something went wrong');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).not.toBeNull();
      expect(result?.typeValue).toBe('error');
      expect(result?.content).toBe('Something went wrong');
      expect(result?.strategyName).toBe('error');
      expect(result?.isFailure).toBe(true);
      expect(result?.isSuccess).toBe(false);
    });

    it('should return null for assistant message', () => {
      const message = createMessage('assistant', 'Hello');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should return null for result message', () => {
      const message = createMessage('result', 'Task done');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should return null for system message', () => {
      const message = createMessage('system', 'System info');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should return null for user message', () => {
      const message = createMessage('user', 'User input');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should detect error regardless of stream end status', () => {
      const message = createMessage('error', 'Error occurred');

      const contextNotEnded = createContext(message, false);
      const resultNotEnded = strategy.detect(contextNotEnded);
      expect(resultNotEnded).not.toBeNull();

      const contextEnded = createContext(message, true);
      const resultEnded = strategy.detect(contextEnded);
      expect(resultEnded).not.toBeNull();
    });
  });

  describe('reset', () => {
    it('should not throw when reset is called', () => {
      expect(() => strategy.reset()).not.toThrow();
    });
  });
});
