import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type {
  CallbackExecutionContext,
  CallbackExecutorService,
} from '../../application/callback/callback-executor.service.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import {
  TaskCompletedEvent,
  TaskFailedEvent,
} from '../../domain/task/events/index.js';
import { IDENTITY_REPOSITORY } from '../persistence/persistence.constants.js';
import { CALLBACK_EXECUTOR_SERVICE } from './callback.constants.js';

@Injectable()
export class CallbackEventListener {
  constructor(
    @Inject(CALLBACK_EXECUTOR_SERVICE)
    private readonly callbackExecutor: CallbackExecutorService,
    @Inject(IDENTITY_REPOSITORY)
    private readonly identityRepository: IdentityRepository,
  ) {}

  @OnEvent(TaskCompletedEvent.eventName, { async: true })
  async handleTaskCompleted(event: TaskCompletedEvent): Promise<void> {
    console.log(
      `[CallbackEventListener] Handling ${TaskCompletedEvent.eventName} for task ${event.task.id.value}`,
    );
    await this.executeCallbacks(event.task, 'completed', event.result);
  }

  @OnEvent(TaskFailedEvent.eventName, { async: true })
  async handleTaskFailed(event: TaskFailedEvent): Promise<void> {
    console.log(
      `[CallbackEventListener] Handling ${TaskFailedEvent.eventName} for task ${event.task.id.value}`,
    );
    await this.executeCallbacks(event.task, 'failed', undefined, event.error);
  }

  private async executeCallbacks(
    task: TaskCompletedEvent['task'],
    status: 'completed' | 'failed',
    result?: string,
    error?: string,
  ): Promise<void> {
    const identity = await this.identityRepository.findById(task.identityRef);
    if (!identity) {
      console.warn(
        `[CallbackEventListener] Identity ${task.identityRef.value} not found for callback execution`,
      );
      return;
    }

    // Build chain path from source task chain
    const chainPath: string[] = task.sourceTaskId
      ? [task.sourceTaskId.value]
      : [];

    const context: CallbackExecutionContext = {
      task,
      identity,
      result,
      error,
      status,
      chainPath,
    };

    try {
      const executionResult =
        await this.callbackExecutor.executeCallbacks(context);

      console.log(
        `[CallbackEventListener] Callback execution completed for task ${task.id.value}: ` +
          `${executionResult.successCount}/${executionResult.totalCallbacks} succeeded`,
      );
    } catch (err) {
      console.error(
        `[CallbackEventListener] Callback execution failed for task ${task.id.value}:`,
        err,
      );
    }
  }
}
