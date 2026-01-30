import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';

/**
 * Error types for task execution
 */
export type TaskExecutionErrorType =
  | 'TASK_NOT_FOUND'
  | 'TASK_NOT_PENDING'
  | 'IDENTITY_NOT_FOUND'
  | 'IDENTITY_HAS_RUNNING_TASK'
  | 'DEPLOYMENT_FAILED'
  | 'SESSION_FAILED'
  | 'EXECUTION_FAILED';

/**
 * Error returned when task execution fails
 */
export interface TaskExecutionError {
  type: TaskExecutionErrorType;
  message: string;
  taskId?: string;
  cause?: Error;
}

/**
 * Result of task execution
 */
export interface TaskExecutionResult {
  task: Task;
  sessionId: string;
  workingDirectory: string;
}

/**
 * Service interface for executing tasks
 */
export interface TaskExecutorService {
  /**
   * Execute a task by starting a session and sending the task prompt.
   * - Validates task is in pending status
   * - Validates no other task is in_progress for the same identity
   * - Deploys the identity to a working directory
   * - Creates a session for the identity
   * - Transitions task to in_progress
   *
   * @param taskId The ID of the task to execute
   * @returns The started task or an error
   */
  startTask(taskId: TaskId): Promise<TaskExecutionResult | TaskExecutionError>;

  /**
   * Send the task prompt to the session and begin execution.
   * This is called after startTask to actually send the prompt.
   *
   * @param taskId The ID of the task
   * @returns Success or error
   */
  sendTaskPrompt(taskId: TaskId): Promise<{ success: boolean; error?: string }>;

  /**
   * Mark a task as completed with a result.
   *
   * @param taskId The ID of the task
   * @param result The result of the task
   * @returns The updated task or an error
   */
  completeTask(
    taskId: TaskId,
    result: string,
  ): Promise<Task | TaskExecutionError>;

  /**
   * Mark a task as failed with an error message.
   *
   * @param taskId The ID of the task
   * @param error The error message
   * @returns The updated task or an error
   */
  failTask(
    taskId: TaskId,
    errorMessage: string,
  ): Promise<Task | TaskExecutionError>;

  /**
   * Cancel a task and stop its session if running.
   *
   * @param taskId The ID of the task
   * @returns The updated task or an error
   */
  cancelTask(taskId: TaskId): Promise<Task | TaskExecutionError>;

  /**
   * Delete a task and cascade delete its associated session.
   * Stops the session if it's running, then deletes both the session and task.
   *
   * @param taskId The ID of the task
   * @returns void or an error
   */
  deleteTask(taskId: TaskId): Promise<undefined | TaskExecutionError>;
}
