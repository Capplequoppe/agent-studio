import type { SessionId } from '../../domain/session/value-objects/session-id.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { CompletionSignal } from '../../domain/task/value-objects/completion-signal.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';
import type { SessionMessage } from '../session/session.service.js';

/**
 * Result of processing a message through the completion detector.
 */
export interface CompletionProcessingResult {
  /** Whether completion was detected */
  completed: boolean;
  /** The completion signal if detected */
  signal: CompletionSignal | null;
  /** The updated task if completion was processed */
  task: Task | null;
  /** Error message if processing failed */
  error: string | null;
}

/**
 * Service interface for detecting and handling task completion.
 * Coordinates between session message streams and task state transitions.
 */
export interface TaskCompletionDetector {
  /**
   * Register a session to be monitored for task completion.
   * This creates a mapping between the session and its associated task.
   *
   * @param taskId The task ID to associate with the session
   * @param sessionId The session ID to monitor
   */
  registerSession(taskId: TaskId, sessionId: SessionId): void;

  /**
   * Unregister a session from completion monitoring.
   * Cleans up any resources and state associated with the session.
   *
   * @param sessionId The session ID to unregister
   */
  unregisterSession(sessionId: SessionId): void;

  /**
   * Process a message from a monitored session.
   * Evaluates the message against completion strategies and transitions
   * the associated task if completion is detected.
   *
   * @param sessionId The session ID the message belongs to
   * @param message The message to process
   * @param isStreamEnd Whether this is the final message (stream ended)
   * @returns The result of processing, including any detected completion
   */
  processMessage(
    sessionId: SessionId,
    message: SessionMessage,
    isStreamEnd: boolean,
  ): Promise<CompletionProcessingResult>;

  /**
   * Handle stream end for a session.
   * Called when the message stream ends without an explicit completion signal.
   * This triggers the stream-end completion strategy.
   *
   * @param sessionId The session ID whose stream ended
   * @returns The result of processing, including any detected completion
   */
  handleStreamEnd(sessionId: SessionId): Promise<CompletionProcessingResult>;

  /**
   * Check if a session is currently being monitored.
   *
   * @param sessionId The session ID to check
   * @returns True if the session is registered for monitoring
   */
  isSessionRegistered(sessionId: SessionId): boolean;

  /**
   * Get the task ID associated with a registered session.
   *
   * @param sessionId The session ID to look up
   * @returns The associated task ID, or null if not registered
   */
  getTaskIdForSession(sessionId: SessionId): TaskId | null;
}
