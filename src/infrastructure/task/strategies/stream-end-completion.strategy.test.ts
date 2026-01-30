import { beforeEach, describe, expect, it } from 'vitest';
import type { SessionMessage } from '../../../application/session/session.service.js';
import type { CompletionDetectionContext } from '../../../application/task/completion-strategy.js';
import { StreamEndCompletionStrategy } from './stream-end-completion.strategy.js';

describe('StreamEndCompletionStrategy', () => {
  let strategy: StreamEndCompletionStrategy;

  beforeEach(() => {
    strategy = new StreamEndCompletionStrategy();
  });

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
    messageHistory?: SessionMessage[],
  ): CompletionDetectionContext => ({
    sessionId: 'session-1',
    message,
    isStreamEnd,
    messageHistory: messageHistory ?? [message],
  });

  it('should have the correct name', () => {
    expect(strategy.name).toBe('stream_end');
  });

  describe('detect', () => {
    it('should return null when stream has not ended', () => {
      const message = createMessage('assistant', 'Hello');
      const context = createContext(message, false);

      const result = strategy.detect(context);

      expect(result).toBeNull();
    });

    it('should return signal when stream ends with assistant message in history', () => {
      const assistantMessage = createMessage('assistant', 'Task completed');

      // Detect on stream end with message history containing the assistant message
      const result = strategy.detect(
        createContext(assistantMessage, true, [assistantMessage]),
      );

      expect(result).not.toBeNull();
      expect(result?.typeValue).toBe('stream_end');
      expect(result?.content).toBe('Task completed');
      expect(result?.strategyName).toBe('stream_end');
      expect(result?.isSuccess).toBe(true);
      expect(result?.isFailure).toBe(false);
    });

    it('should extract content from history when no assistant message was accumulated', () => {
      const systemMessage = createMessage('system', 'System info');
      const resultMessage = createMessage('result', 'Final result');
      const history = [systemMessage, resultMessage];

      const context = createContext(systemMessage, true, history);
      const result = strategy.detect(context);

      expect(result).not.toBeNull();
      expect(result?.content).toBe('Final result');
    });

    it('should extract content from assistant message in history', () => {
      const systemMessage = createMessage('system', 'System info');
      const assistantMessage = createMessage('assistant', 'Assistant response');
      const history = [systemMessage, assistantMessage];

      const context = createContext(systemMessage, true, history);
      const result = strategy.detect(context);

      expect(result).not.toBeNull();
      expect(result?.content).toBe('Assistant response');
    });

    it('should use fallback message when no content found', () => {
      const systemMessage = createMessage('system', 'System info');
      const context = createContext(systemMessage, true, [systemMessage]);

      const result = strategy.detect(context);

      expect(result).not.toBeNull();
      expect(result?.content).toBe('Task completed (no content captured)');
    });
  });

  describe('reset', () => {
    it('should not throw when reset is called (stateless strategy)', () => {
      expect(() => strategy.reset()).not.toThrow();
    });
  });
});
