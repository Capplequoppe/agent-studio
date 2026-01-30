import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../../application/task/completion-strategy.js';
import type { CompletionSignal } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignal as CompletionSignalFactory } from '../../../domain/task/value-objects/completion-signal.js';
import { CompletionSignalType } from '../../../domain/task/value-objects/completion-signal-type.js';

/**
 * Strategy that detects task completion when the message stream ends.
 * This is a fallback strategy that triggers when the stream naturally ends
 * without an explicit result message.
 *
 * This strategy is stateless - it extracts content from the message history
 * in the context rather than maintaining internal state.
 */
export class StreamEndCompletionStrategy implements CompletionStrategy {
  readonly name = 'stream_end';

  detect(context: CompletionDetectionContext): CompletionSignal | null {
    // Only trigger on stream end
    if (!context.isStreamEnd) {
      return null;
    }

    // Extract the last meaningful content from history
    const content = this.extractLastContent(context);

    return CompletionSignalFactory.create(
      CompletionSignalType.streamEnd(),
      content,
      this.name,
    );
  }

  reset(): void {
    // Stateless - no state to reset
  }

  private extractLastContent(context: CompletionDetectionContext): string {
    // Look for the last assistant or result message in history
    for (let i = context.messageHistory.length - 1; i >= 0; i--) {
      const msg = context.messageHistory[i];
      if (msg && (msg.type === 'assistant' || msg.type === 'result')) {
        return msg.content;
      }
    }
    return 'Task completed (no content captured)';
  }
}
