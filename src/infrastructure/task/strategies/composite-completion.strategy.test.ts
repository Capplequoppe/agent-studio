import { describe, expect, it, vi } from 'vitest';
import type { SessionMessage } from '../../../application/session/session.service.js';
import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../../application/task/completion-strategy.js';
import type { CompletionSignal } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignal as CompletionSignalFactory } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignalType } from '../../../domain/task/value-objects/completion-signal-type.js';
import { CompositeCompletionStrategy } from './composite-completion.strategy.js';

describe('CompositeCompletionStrategy', () => {
  const createMockStrategy = (
    name: string,
    detectResult: CompletionSignal | null = null,
  ): CompletionStrategy => ({
    name,
    detect: vi.fn().mockReturnValue(detectResult),
    reset: vi.fn(),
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
  ): CompletionDetectionContext => ({
    sessionId: 'session-1',
    message,
    isStreamEnd,
    messageHistory: [message],
  });

  it('should have the correct name', () => {
    const composite = new CompositeCompletionStrategy([]);
    expect(composite.name).toBe('composite');
  });

  describe('detect', () => {
    it('should return null when no strategies detect completion', () => {
      const strategy1 = createMockStrategy('strategy1', null);
      const strategy2 = createMockStrategy('strategy2', null);
      const composite = new CompositeCompletionStrategy([strategy1, strategy2]);

      const message = createMessage('assistant', 'Hello');
      const context = createContext(message);

      const result = composite.detect(context);

      expect(result).toBeNull();
      expect(strategy1.detect).toHaveBeenCalledWith(context);
      expect(strategy2.detect).toHaveBeenCalledWith(context);
    });

    it('should return first detected signal', () => {
      const signal1 = CompletionSignalFactory.create(
        CompletionSignalType.error(),
        'Error content',
        'strategy1',
      );
      const signal2 = CompletionSignalFactory.create(
        CompletionSignalType.resultMessage(),
        'Result content',
        'strategy2',
      );

      const strategy1 = createMockStrategy('strategy1', signal1);
      const strategy2 = createMockStrategy('strategy2', signal2);
      const composite = new CompositeCompletionStrategy([strategy1, strategy2]);

      const message = createMessage('error', 'Error');
      const context = createContext(message);

      const result = composite.detect(context);

      expect(result).toBe(signal1);
      expect(strategy1.detect).toHaveBeenCalledWith(context);
      // Second strategy should not be called since first detected
      expect(strategy2.detect).not.toHaveBeenCalled();
    });

    it('should continue to next strategy if first returns null', () => {
      const signal2 = CompletionSignalFactory.create(
        CompletionSignalType.resultMessage(),
        'Result content',
        'strategy2',
      );

      const strategy1 = createMockStrategy('strategy1', null);
      const strategy2 = createMockStrategy('strategy2', signal2);
      const composite = new CompositeCompletionStrategy([strategy1, strategy2]);

      const message = createMessage('result', 'Result');
      const context = createContext(message);

      const result = composite.detect(context);

      expect(result).toBe(signal2);
      expect(strategy1.detect).toHaveBeenCalled();
      expect(strategy2.detect).toHaveBeenCalled();
    });

    it('should respect strategy order (priority)', () => {
      const signal1 = CompletionSignalFactory.create(
        CompletionSignalType.error(),
        'Error',
        'error_strategy',
      );
      const signal2 = CompletionSignalFactory.create(
        CompletionSignalType.resultMessage(),
        'Result',
        'result_strategy',
      );

      // Both strategies would detect, but error has higher priority
      const errorStrategy = createMockStrategy('error_strategy', signal1);
      const resultStrategy = createMockStrategy('result_strategy', signal2);

      const composite = new CompositeCompletionStrategy([
        errorStrategy,
        resultStrategy,
      ]);

      const message = createMessage('error', 'Error');
      const context = createContext(message);

      const result = composite.detect(context);

      expect(result?.strategyName).toBe('error_strategy');
      expect(result?.typeValue).toBe('error');
    });
  });

  describe('reset', () => {
    it('should reset all strategies', () => {
      const strategy1 = createMockStrategy('strategy1');
      const strategy2 = createMockStrategy('strategy2');
      const composite = new CompositeCompletionStrategy([strategy1, strategy2]);

      composite.reset();

      expect(strategy1.reset).toHaveBeenCalled();
      expect(strategy2.reset).toHaveBeenCalled();
    });
  });

  describe('getStrategyNames', () => {
    it('should return names of all strategies', () => {
      const strategy1 = createMockStrategy('first');
      const strategy2 = createMockStrategy('second');
      const strategy3 = createMockStrategy('third');
      const composite = new CompositeCompletionStrategy([
        strategy1,
        strategy2,
        strategy3,
      ]);

      const names = composite.getStrategyNames();

      expect(names).toEqual(['first', 'second', 'third']);
    });

    it('should return empty array for no strategies', () => {
      const composite = new CompositeCompletionStrategy([]);
      expect(composite.getStrategyNames()).toEqual([]);
    });
  });
});
