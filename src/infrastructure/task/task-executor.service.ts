import { Inject, Injectable } from '@nestjs/common';
import type { DeployService } from '../../application/deploy/deploy.service.js';
import type { SessionService } from '../../application/session/session.service.js';
import type { TaskCompletionDetector } from '../../application/task/task-completion-detector.js';
import type {
  TaskExecutionError,
  TaskExecutionResult,
  TaskExecutorService,
} from '../../application/task/task-executor.service.js';
import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import type { Session } from '../../domain/session/session.entity.js';
import type { SessionRepository } from '../../domain/session/session.repository.js';
import { isOk } from '../../domain/shared/result.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';
import { DEPLOY_SERVICE } from '../deploy/deploy.constants.js';
import {
  IDENTITY_REPOSITORY,
  TASK_REPOSITORY,
} from '../persistence/persistence.constants.js';
import {
  SESSION_REPOSITORY,
  SESSION_SERVICE,
} from '../session/session.constants.js';
import { TASK_COMPLETION_DETECTOR } from './task.constants.js';

const DEFAULT_OUTPUT_PATH = '.deployments';
const DEFAULT_MODEL = 'claude-sonnet-4-5-20250929';

@Injectable()
export class TaskExecutorServiceImpl implements TaskExecutorService {
  constructor(
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    @Inject(IDENTITY_REPOSITORY)
    private readonly identityRepository: IdentityRepository,
    @Inject(DEPLOY_SERVICE)
    private readonly deployService: DeployService,
    @Inject(SESSION_SERVICE)
    private readonly sessionService: SessionService,
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepository,
    @Inject(TASK_COMPLETION_DETECTOR)
    private readonly completionDetector: TaskCompletionDetector,
  ) {}

  async startTask(
    taskId: TaskId,
  ): Promise<TaskExecutionResult | TaskExecutionError> {
    // 1. Find the task
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        type: 'TASK_NOT_FOUND',
        message: `Task with ID ${taskId.value} not found`,
        taskId: taskId.value,
      };
    }

    // 2. Validate task is pending
    if (!task.status.isPending) {
      return {
        type: 'TASK_NOT_PENDING',
        message: `Task is not in pending status. Current status: ${task.status.value}`,
        taskId: taskId.value,
      };
    }

    // 3. Find the identity
    const identity = await this.identityRepository.findById(task.identityRef);
    if (!identity) {
      return {
        type: 'IDENTITY_NOT_FOUND',
        message: `Identity with ID ${task.identityRef.value} not found`,
        taskId: taskId.value,
      };
    }

    // 4. Check for running tasks for this identity
    const runningTasks = await this.taskRepository.findByIdentityIdAndStatus(
      task.identityRef,
      'in_progress',
    );
    if (runningTasks.length > 0) {
      return {
        type: 'IDENTITY_HAS_RUNNING_TASK',
        message: `Identity ${identity.name.value} already has a running task`,
        taskId: taskId.value,
      };
    }

    // 5. Deploy the identity
    let deployedPath: string;
    try {
      const deployResult = await this.deployService.deployIdentityById(
        task.identityRef,
        {
          outputPath: DEFAULT_OUTPUT_PATH,
          overwrite: true,
        },
      );
      deployedPath = deployResult.deployedPath;
    } catch (error) {
      const execError: TaskExecutionError = {
        type: 'DEPLOYMENT_FAILED',
        message: `Failed to deploy identity: ${error instanceof Error ? error.message : String(error)}`,
        taskId: taskId.value,
      };
      if (error instanceof Error) {
        execError.cause = error;
      }
      return execError;
    }

    // 6. Start a session
    let session: Session;
    try {
      session = await this.sessionService.startSession({
        workingDirectory: deployedPath,
        model: DEFAULT_MODEL,
      });
    } catch (error) {
      const execError: TaskExecutionError = {
        type: 'SESSION_FAILED',
        message: `Failed to start session: ${error instanceof Error ? error.message : String(error)}`,
        taskId: taskId.value,
      };
      if (error instanceof Error) {
        execError.cause = error;
      }
      return execError;
    }

    // 7. Transition task to in_progress
    const startResult = task.start(session.id);
    if (!isOk(startResult)) {
      // Try to stop the session if task transition fails
      try {
        await this.sessionService.stopSession(session.id);
      } catch {
        // Ignore cleanup errors
      }
      return {
        type: 'EXECUTION_FAILED',
        message: startResult.error.message,
        taskId: taskId.value,
      };
    }

    const startedTask = startResult.value;
    await this.taskRepository.save(startedTask);

    // 8. Register session with completion detector
    this.completionDetector.registerSession(taskId, session.id);

    // 9. Send the task prompt to the session
    // This is done asynchronously - we don't wait for the response
    // The prompt will be sent once the session is ready
    this.sendTaskPromptWhenReady(startedTask, identity).catch((error) => {
      console.error(`Failed to send prompt for task ${taskId.value}:`, error);
    });

    return {
      task: startedTask,
      sessionId: session.id.value,
      workingDirectory: deployedPath,
    };
  }

  /**
   * Send the task prompt to the session and start monitoring for completion.
   * The session might still be in "pending" state, but the SDK session is active.
   * Prepends the persona context to the task prompt.
   */
  private async sendTaskPromptWhenReady(
    task: Task,
    identity: Identity,
  ): Promise<void> {
    if (!task.sessionRef) {
      console.error('Task has no session reference');
      return;
    }

    const sessionRef = task.sessionRef;

    console.log(
      `[Task ${task.id.value}] Preparing to send prompt to session ${sessionRef.value}`,
    );

    // Give the session a moment to initialize, but don't wait for "running" status
    // The SDK session is ready to receive messages even if our domain status is still "pending"
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Build persona context from identity
    const personaContext = `# ${identity.name.value}\n\n> ${identity.description.value}\n\n${identity.content.value}`;

    // Prepend persona context to the task prompt
    const fullPrompt = `${personaContext}\n\n---\n\n## Task\n\n${task.prompt.value}`;

    // Send the prompt - this will trigger the session to start processing
    const result = await this.sessionService.sendMessage(
      sessionRef,
      fullPrompt,
    );

    if (!result.success) {
      console.error(
        `[Task ${task.id.value}] Failed to send task prompt: ${result.error}`,
      );
      // Fail the task if we couldn't send the prompt
      await this.completionDetector.processMessage(
        sessionRef,
        {
          type: 'error',
          content: result.error ?? 'Failed to send task prompt',
          uuid: crypto.randomUUID(),
          sessionId: sessionRef.value,
          raw: null,
        },
        false,
      );
      return;
    }

    console.log(
      `[Task ${task.id.value}] Successfully sent prompt to session, starting message stream consumption`,
    );

    // Start consuming the message stream in the background
    this.consumeSessionMessages(task.id, sessionRef).catch((error) => {
      console.error(
        `[Task ${task.id.value}] Error consuming session messages:`,
        error,
      );
    });
  }

  /**
   * Consume messages from the session stream and forward to the completion detector.
   * This runs in the background and continues until the stream ends or completion is detected.
   */
  private async consumeSessionMessages(
    taskId: TaskId,
    sessionId: import('../../domain/session/value-objects/session-id.js').SessionId,
  ): Promise<void> {
    console.log(
      `[Task ${taskId.value}] Starting to consume messages from session ${sessionId.value}`,
    );

    try {
      const messageStream = this.sessionService.streamMessages(sessionId);

      for await (const message of messageStream) {
        // Forward each message to the completion detector
        const result = await this.completionDetector.processMessage(
          sessionId,
          message,
          false,
        );

        if (result.completed) {
          console.log(
            `[Task ${taskId.value}] Completion detected by detector, stopping message consumption`,
          );
          break;
        }
      }

      // Stream ended naturally - notify detector
      const endResult =
        await this.completionDetector.handleStreamEnd(sessionId);
      if (endResult.completed) {
        console.log(`[Task ${taskId.value}] Stream end triggered completion`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[Task ${taskId.value}] Error consuming session messages: ${errorMessage}`,
      );

      // Forward error to detector
      await this.completionDetector.processMessage(
        sessionId,
        {
          type: 'error',
          content: errorMessage,
          uuid: crypto.randomUUID(),
          sessionId: sessionId.value,
          raw: error,
        },
        false,
      );
    }
  }

  async sendTaskPrompt(
    taskId: TaskId,
  ): Promise<{ success: boolean; error?: string }> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        success: false,
        error: `Task with ID ${taskId.value} not found`,
      };
    }

    if (!task.status.isInProgress) {
      return {
        success: false,
        error: `Task is not in progress. Current status: ${task.status.value}`,
      };
    }

    if (!task.sessionRef) {
      return { success: false, error: 'Task has no session reference' };
    }

    const result = await this.sessionService.sendMessage(
      task.sessionRef,
      task.prompt.value,
    );

    return result;
  }

  async completeTask(
    taskId: TaskId,
    result: string,
  ): Promise<Task | TaskExecutionError> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        type: 'TASK_NOT_FOUND',
        message: `Task with ID ${taskId.value} not found`,
        taskId: taskId.value,
      };
    }

    const completeResult = task.complete(result);
    if (!isOk(completeResult)) {
      return {
        type: 'EXECUTION_FAILED',
        message: completeResult.error.message,
        taskId: taskId.value,
      };
    }

    const completedTask = completeResult.value;

    // Unregister and stop the session if it exists
    if (task.sessionRef) {
      this.completionDetector.unregisterSession(task.sessionRef);
      try {
        await this.sessionService.stopSession(task.sessionRef);
      } catch {
        // Ignore errors when stopping session
      }
    }

    await this.taskRepository.save(completedTask);
    return completedTask;
  }

  async failTask(
    taskId: TaskId,
    errorMessage: string,
  ): Promise<Task | TaskExecutionError> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        type: 'TASK_NOT_FOUND',
        message: `Task with ID ${taskId.value} not found`,
        taskId: taskId.value,
      };
    }

    const failResult = task.fail(errorMessage);
    if (!isOk(failResult)) {
      return {
        type: 'EXECUTION_FAILED',
        message: failResult.error.message,
        taskId: taskId.value,
      };
    }

    const failedTask = failResult.value;

    // Unregister and stop the session if it exists
    if (task.sessionRef) {
      this.completionDetector.unregisterSession(task.sessionRef);
      try {
        await this.sessionService.stopSession(task.sessionRef);
      } catch {
        // Ignore errors when stopping session
      }
    }

    await this.taskRepository.save(failedTask);
    return failedTask;
  }

  async cancelTask(taskId: TaskId): Promise<Task | TaskExecutionError> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        type: 'TASK_NOT_FOUND',
        message: `Task with ID ${taskId.value} not found`,
        taskId: taskId.value,
      };
    }

    const cancelResult = task.cancel();
    if (!isOk(cancelResult)) {
      return {
        type: 'EXECUTION_FAILED',
        message: cancelResult.error.message,
        taskId: taskId.value,
      };
    }

    const cancelledTask = cancelResult.value;

    // Unregister and stop the session if it exists and task was in progress
    if (task.sessionRef && task.status.isInProgress) {
      this.completionDetector.unregisterSession(task.sessionRef);
      try {
        await this.sessionService.stopSession(task.sessionRef);
      } catch {
        // Ignore errors when stopping session
      }
    }

    await this.taskRepository.save(cancelledTask);
    return cancelledTask;
  }

  async deleteTask(taskId: TaskId): Promise<undefined | TaskExecutionError> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      return {
        type: 'TASK_NOT_FOUND',
        message: `Task with ID ${taskId.value} not found`,
        taskId: taskId.value,
      };
    }

    // If task has a session, unregister, stop, and delete it
    if (task.sessionRef) {
      this.completionDetector.unregisterSession(task.sessionRef);

      try {
        // Stop the session if it's active
        await this.sessionService.stopSession(task.sessionRef);
      } catch {
        // Ignore errors when stopping session
      }

      try {
        // Delete the session from repository
        await this.sessionRepository.delete(task.sessionRef);
        console.log(
          `Deleted session ${task.sessionRef.value} for task ${taskId.value}`,
        );
      } catch (error) {
        console.error(
          `Failed to delete session ${task.sessionRef.value}:`,
          error,
        );
      }
    }

    // Delete the task
    await this.taskRepository.delete(taskId);
    console.log(`Deleted task ${taskId.value}`);
    return undefined;
  }
}

/**
 * Type guard to check if result is an error
 */
export function isTaskExecutionError(
  result: Task | TaskExecutionResult | TaskExecutionError,
): result is TaskExecutionError {
  return 'type' in result && 'message' in result;
}
