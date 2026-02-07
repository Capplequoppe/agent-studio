import { Inject, Injectable } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class, not just the type
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { SessionMessage } from '../../application/session/session.service.js';
import type {
  CompletionDetectionContext,
  CompletionStrategy,
} from '../../application/task/completion-strategy.js';
import type {
  CompletionProcessingResult,
  TaskCompletionDetector,
} from '../../application/task/task-completion-detector.js';
import type { SessionId } from '../../domain/session/value-objects/session-id.js';
import { isOk } from '../../domain/shared/result.js';
import {
  TaskCompletedEvent,
  TaskFailedEvent,
} from '../../domain/task/events/index.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import type { CompletionSignal } from '../../domain/task/value-objects/completion-signal.js';
import type { TaskId } from '../../domain/task/value-objects/task-id.js';
import { TASK_REPOSITORY } from '../persistence/persistence.constants.js';
import { COMPLETION_STRATEGY } from './task.constants.js';

interface SessionState {
  taskId: TaskId;
  messageHistory: SessionMessage[];
  completed: boolean;
}

/**
 * Implementation of TaskCompletionDetector that coordinates completion
 * detection between sessions and tasks using configurable strategies.
 */
@Injectable()
export class TaskCompletionDetectorService implements TaskCompletionDetector {
  private readonly sessions = new Map<string, SessionState>();

  constructor(
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    @Inject(COMPLETION_STRATEGY)
    private readonly strategy: CompletionStrategy,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  registerSession(taskId: TaskId, sessionId: SessionId): void {
    const sessionIdValue = sessionId.value;

    if (this.sessions.has(sessionIdValue)) {
      console.warn(
        `[TaskCompletionDetector] Session ${sessionIdValue} already registered, updating task ID`,
      );
    }

    this.sessions.set(sessionIdValue, {
      taskId,
      messageHistory: [],
      completed: false,
    });

    console.log(
      `[TaskCompletionDetector] Registered session ${sessionIdValue} for task ${taskId.value}`,
    );
  }

  unregisterSession(sessionId: SessionId): void {
    const sessionIdValue = sessionId.value;
    const state = this.sessions.get(sessionIdValue);

    if (state) {
      this.sessions.delete(sessionIdValue);
      this.strategy.reset();
      console.log(
        `[TaskCompletionDetector] Unregistered session ${sessionIdValue}`,
      );
    }
  }

  async processMessage(
    sessionId: SessionId,
    message: SessionMessage,
    isStreamEnd: boolean,
  ): Promise<CompletionProcessingResult> {
    const sessionIdValue = sessionId.value;
    const state = this.sessions.get(sessionIdValue);

    if (!state) {
      return {
        completed: false,
        signal: null,
        task: null,
        error: `Session ${sessionIdValue} is not registered for completion detection`,
      };
    }

    // Don't process if already completed
    if (state.completed) {
      return {
        completed: true,
        signal: null,
        task: null,
        error: null,
      };
    }

    // Add message to history
    state.messageHistory.push(message);

    // Create detection context
    const context: CompletionDetectionContext = {
      sessionId: sessionIdValue,
      message,
      isStreamEnd,
      messageHistory: state.messageHistory,
    };

    // Detect completion
    const signal = this.strategy.detect(context);

    if (signal === null) {
      return {
        completed: false,
        signal: null,
        task: null,
        error: null,
      };
    }

    // Process the completion
    return this.handleCompletion(sessionIdValue, state, signal);
  }

  async handleStreamEnd(
    sessionId: SessionId,
  ): Promise<CompletionProcessingResult> {
    const sessionIdValue = sessionId.value;
    const state = this.sessions.get(sessionIdValue);

    if (!state) {
      return {
        completed: false,
        signal: null,
        task: null,
        error: `Session ${sessionIdValue} is not registered for completion detection`,
      };
    }

    // Don't process if already completed
    if (state.completed) {
      return {
        completed: true,
        signal: null,
        task: null,
        error: null,
      };
    }

    // Get last message or create a synthetic one
    const lastMessage: SessionMessage = state.messageHistory.at(-1) ?? {
      type: 'system',
      content: 'Stream ended',
      uuid: crypto.randomUUID(),
      sessionId: sessionIdValue,
      raw: null,
    };

    // Create detection context with stream end flag
    const context: CompletionDetectionContext = {
      sessionId: sessionIdValue,
      message: lastMessage,
      isStreamEnd: true,
      messageHistory: state.messageHistory,
    };

    // Detect completion
    const signal = this.strategy.detect(context);

    if (signal === null) {
      return {
        completed: false,
        signal: null,
        task: null,
        error: null,
      };
    }

    // Process the completion
    return this.handleCompletion(sessionIdValue, state, signal);
  }

  isSessionRegistered(sessionId: SessionId): boolean {
    return this.sessions.has(sessionId.value);
  }

  getTaskIdForSession(sessionId: SessionId): TaskId | null {
    const state = this.sessions.get(sessionId.value);
    return state?.taskId ?? null;
  }

  private async handleCompletion(
    sessionIdValue: string,
    state: SessionState,
    signal: CompletionSignal,
  ): Promise<CompletionProcessingResult> {
    // Mark as completed and clear message history to free memory
    state.completed = true;
    state.messageHistory = [];

    console.log(
      `[TaskCompletionDetector] Completion detected for session ${sessionIdValue} ` +
        `by strategy '${signal.strategyName}' (type: ${signal.typeValue})`,
    );

    try {
      // Find and update the task
      const task = await this.taskRepository.findById(state.taskId);

      if (!task) {
        return {
          completed: true,
          signal,
          task: null,
          error: `Task ${state.taskId.value} not found`,
        };
      }

      // Check if task is in progress (can be completed/failed)
      if (!task.status.isInProgress) {
        console.log(
          `[TaskCompletionDetector] Task ${state.taskId.value} is not in progress ` +
            `(status: ${task.status.value}), skipping state transition`,
        );
        return {
          completed: true,
          signal,
          task,
          error: null,
        };
      }

      // Transition task based on signal type
      let updatedTask: Task;
      if (signal.isSuccess) {
        const completeResult = task.complete(signal.content);
        if (!isOk(completeResult)) {
          return {
            completed: true,
            signal,
            task: null,
            error: completeResult.error.message,
          };
        }
        updatedTask = completeResult.value;
        console.log(
          `[TaskCompletionDetector] Task ${state.taskId.value} marked as completed`,
        );
      } else {
        const failResult = task.fail(signal.content);
        if (!isOk(failResult)) {
          return {
            completed: true,
            signal,
            task: null,
            error: failResult.error.message,
          };
        }
        updatedTask = failResult.value;
        console.log(
          `[TaskCompletionDetector] Task ${state.taskId.value} marked as failed`,
        );
      }

      // Persist the updated task
      await this.taskRepository.save(updatedTask);

      // Emit event for callback processing (decoupled from this service)
      this.emitTaskCompletionEvent(updatedTask);

      return {
        completed: true,
        signal,
        task: updatedTask,
        error: null,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      console.error(
        `[TaskCompletionDetector] Error handling completion for task ${state.taskId.value}:`,
        error,
      );
      return {
        completed: true,
        signal,
        task: null,
        error: errorMessage,
      };
    }
  }

  private emitTaskCompletionEvent(task: Task): void {
    if (task.status.isCompleted) {
      this.eventEmitter.emit(
        TaskCompletedEvent.eventName,
        new TaskCompletedEvent(task, task.result),
      );
      console.log(
        `[TaskCompletionDetector] Emitted ${TaskCompletedEvent.eventName} for task ${task.id.value}`,
      );
    } else if (task.status.isFailed) {
      this.eventEmitter.emit(
        TaskFailedEvent.eventName,
        new TaskFailedEvent(task, task.error),
      );
      console.log(
        `[TaskCompletionDetector] Emitted ${TaskFailedEvent.eventName} for task ${task.id.value}`,
      );
    }
  }
}
