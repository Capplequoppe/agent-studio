import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../../application/task/completion-strategy.js';
import type { CompletionSignal } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignal as CompletionSignalFactory } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignalType } from '../../../domain/task/value-objects/completion-signal-type.js';

/**
 * Strategy that detects task failure when an error message is received.
 * This strategy has the highest priority and triggers immediately on any error.
 */
export class ErrorCompletionStrategy implements CompletionStrategy {
  readonly name = 'error';

  detect(context: CompletionDetectionContext): CompletionSignal | null {
    // Check if the current message is an error
    if (context.message.type !== 'error') {
      return null;
    }

    return CompletionSignalFactory.create(
      CompletionSignalType.error(),
      context.message.content,
      this.name,
    );
  }

  reset(): void {
    // No state to reset
  }
}
