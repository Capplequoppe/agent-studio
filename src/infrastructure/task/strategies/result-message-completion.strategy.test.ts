import { describe, expect, it } from 'vitest';
import type { SessionMessage } from '../../../application/session/session.service.js';
import type { CompletionDetectionContext } from '../../../application/task/completion-strategy.js';
import { ResultMessageCompletionStrategy } from './result-message-completion.strategy.js';

describe('ResultMessageCompletionStrategy', () => {
  const strategy = new ResultMessageCompletionStrategy();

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
    expect(strategy.name).toBe('result_message');
  });

  describe('detect', () => {
    it('should return signal for result message', () => {
      const message = createMessage('result', 'Task completed successfully');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).not.toBeNull();
      expect(result?.typeValue).toBe('result_message');
      expect(result?.content).toBe('Task completed successfully');
      expect(result?.strategyName).toBe('result_message');
      expect(result?.isSuccess).toBe(true);
      expect(result?.isFailure).toBe(false);
    });

    it('should return null for assistant message', () => {
      const message = createMessage('assistant', 'Hello');
      const context = createContext(message);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should return null for error message', () => {
      const message = createMessage('error', 'Something failed');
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

    it('should detect result regardless of stream end status', () => {
      const message = createMessage('result', 'Done');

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
