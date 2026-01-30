import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../../application/task/completion-strategy.js';
import type { CompletionSignal } from '../../../domain/task/value-objects/completion-signal.js';

/**
 * Composite strategy that combines multiple completion strategies.
 * Evaluates strategies in priority order and returns the first detected signal.
 *
 * Default priority order:
 * 1. ErrorCompletionStrategy - Fail fast on errors
 * 2. ResultMessageCompletionStrategy - SDK result message signals completion
 * 3. StreamEndCompletionStrategy - Fallback when stream ends naturally
 */
export class CompositeCompletionStrategy implements CompletionStrategy {
  readonly name = 'composite';

  constructor(private readonly strategies: CompletionStrategy[]) {}

  detect(context: CompletionDetectionContext): CompletionSignal | null {
    for (const strategy of this.strategies) {
      const signal = strategy.detect(context);
      if (signal !== null) {
        return signal;
      }
    }
    return null;
  }

  reset(): void {
    for (const strategy of this.strategies) {
      strategy.reset();
    }
  }

  /**
   * Get the names of all contained strategies.
   */
  getStrategyNames(): string[] {
    return this.strategies.map((s) => s.name);
  }
}
