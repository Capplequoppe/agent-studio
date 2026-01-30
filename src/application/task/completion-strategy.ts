import type { CompletionSignal } from '../../domain/task/value-objects/completion-signal.js';
import type { SessionMessage } from '../session/session.service.js';

/**
 * Context provided to completion strategies for detection.
 */
export interface CompletionDetectionContext {
  /** The session ID being monitored */
  sessionId: string;
  /** The current message to evaluate */
  message: SessionMessage;
  /** Whether the stream has ended */
  isStreamEnd: boolean;
  /** All messages received in this session (for context) */
  messageHistory: readonly SessionMessage[];
}

/**
 * Strategy interface for detecting task completion.
 * Implementations analyze messages and stream state to determine
 * when a task has completed (successfully or with an error).
 */
export interface CompletionStrategy {
  /**
   * Unique name identifying this strategy.
   */
  readonly name: string;

  /**
   * Analyze the context to detect if the task has completed.
   *
   * @param context The detection context containing message and stream state
   * @returns A CompletionSignal if completion is detected, null otherwise
   */
  detect(context: CompletionDetectionContext): CompletionSignal | null;

  /**
   * Reset any internal state accumulated during detection.
   * Called when a session is unregistered or when starting fresh.
   */
  reset(): void;
}
