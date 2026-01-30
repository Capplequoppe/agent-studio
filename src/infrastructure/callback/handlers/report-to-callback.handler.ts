import { Inject, Injectable } from '@nestjs/common';
import type {
  CallbackExecutionContext,
  CallbackHandler,
  CallbackHandlerResult,
} from '../../../application/callback/callback-handler.js';
import type {
  TaskExecutionError,
  TaskExecutorService,
} from '../../../application/task/task-executor.service.js';
import type { Callback } from '../../../domain/callback/callback.entity.js';
import type { IdentityRepository } from '../../../domain/identity/identity.repository.js';
import { isOk } from '../../../domain/shared/result.js';
import { createTask } from '../../../domain/task/task.factory.js';
import type { TaskRepository } from '../../../domain/task/task.repository.js';
import {
  IDENTITY_REPOSITORY,
  TASK_REPOSITORY,
} from '../../persistence/persistence.constants.js';
import { TASK_EXECUTOR_SERVICE } from '../../task/task.constants.js';

const MAX_CHAIN_DEPTH = 10;

@Injectable()
export class ReportToCallbackHandler implements CallbackHandler {
  constructor(
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    @Inject(IDENTITY_REPOSITORY)
    private readonly identityRepository: IdentityRepository,
    @Inject(TASK_EXECUTOR_SERVICE)
    private readonly taskExecutorService: TaskExecutorService,
  ) {}

  canHandle(callback: Callback): boolean {
    return callback.type.isReportTo;
  }

  async handle(
    callback: Callback,
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult> {
    const config = callback.reportToConfig;
    if (!config) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: 'ReportTo config is missing',
      };
    }

    // Check chain depth
    const newChainDepth = context.task.chainDepth + 1;
    if (newChainDepth > MAX_CHAIN_DEPTH) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: `Maximum chain depth (${MAX_CHAIN_DEPTH}) exceeded`,
      };
    }

    // Check for cycle - target identity already in chain
    const targetIdentityIdValue = config.targetIdentityId.value;
    if (context.chainPath.includes(targetIdentityIdValue)) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: `Cycle detected: identity ${targetIdentityIdValue} already in chain path`,
      };
    }

    // Validate target identity exists
    const targetIdentity = await this.identityRepository.findById(
      config.targetIdentityId,
    );
    if (!targetIdentity) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: `Target identity ${targetIdentityIdValue} not found`,
      };
    }

    // Render the prompt template
    const renderInput: {
      status: 'completed' | 'failed';
      sourceTaskId: string;
      sourceTaskTitle: string;
      sourceIdentityName: string;
      result?: string;
      error?: string;
    } = {
      status: context.status,
      sourceTaskId: context.task.id.value,
      sourceTaskTitle: context.task.title.value,
      sourceIdentityName: context.identity.name.value,
    };
    if (context.result !== undefined) renderInput.result = context.result;
    if (context.error !== undefined) renderInput.error = context.error;
    const renderedPrompt = config.renderPrompt(renderInput);

    // Create the new task
    const taskResult = createTask({
      title: config.taskTitle,
      prompt: renderedPrompt,
      priority: config.priority,
      identityRef: config.targetIdentityId,
      sourceTaskId: context.task.id,
      chainDepth: newChainDepth,
    });

    if (!isOk(taskResult)) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: `Failed to create task: ${taskResult.error.message}`,
      };
    }

    const newTask = taskResult.value;

    // Save the task
    await this.taskRepository.save(newTask);

    // Auto-start the task
    const startResult = await this.taskExecutorService.startTask(newTask.id);

    if (this.isTaskExecutionError(startResult)) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'report_to',
        message: `Task created but failed to start: ${startResult.message}`,
        createdTaskId: newTask.id.value,
      };
    }

    return {
      success: true,
      callbackId: callback.id.value,
      callbackType: 'report_to',
      message: `Created and started task for identity ${targetIdentity.name.value}`,
      createdTaskId: newTask.id.value,
    };
  }

  private isTaskExecutionError(result: unknown): result is TaskExecutionError {
    return (
      typeof result === 'object' &&
      result !== null &&
      'type' in result &&
      'message' in result
    );
  }
}
