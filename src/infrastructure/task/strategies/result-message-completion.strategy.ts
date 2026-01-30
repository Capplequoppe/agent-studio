import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../../application/task/completion-strategy.js';
import type { CompletionSignal } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignal as CompletionSignalFactory } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignalType } from '../../../domain/task/value-objects/completion-signal-type.js';

/**
 * Strategy that detects task completion when a 'result' type message is received.
 * The Claude Agent SDK sends a result message when the agent has finished
 * processing and produced a final response.
 */
export class ResultMessageCompletionStrategy implements CompletionStrategy {
  readonly name = 'result_message';

  detect(context: CompletionDetectionContext): CompletionSignal | null {
    // Check if the current message is a result message
    if (context.message.type !== 'result') {
      return null;
    }

    return CompletionSignalFactory.create(
      CompletionSignalType.resultMessage(),
      context.message.content,
      this.name,
    );
  }

  reset(): void {
    // No state to reset
  }
}
