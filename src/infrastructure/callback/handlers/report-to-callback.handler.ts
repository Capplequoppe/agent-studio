import { Inject, Injectable } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class, not just the type
import { EventEmitter2 } from '@nestjs/event-emitter';
import type {
  CallbackExecutionContext,
  CallbackHandler,
  CallbackHandlerResult,
} from '../../../application/callback/callback-handler.js';
import type { Callback } from '../../../domain/callback/callback.entity.js';
import type { IdentityRepository } from '../../../domain/identity/identity.repository.js';
import { isOk } from '../../../domain/shared/result.js';
import { TaskCreatedEvent } from '../../../domain/task/events/index.js';
import { createTask } from '../../../domain/task/task.factory.js';
import type { TaskRepository } from '../../../domain/task/task.repository.js';
import {
  IDENTITY_REPOSITORY,
  TASK_REPOSITORY,
} from '../../persistence/persistence.constants.js';

const MAX_CHAIN_DEPTH = 10;

@Injectable()
export class ReportToCallbackHandler implements CallbackHandler {
  constructor(
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    @Inject(IDENTITY_REPOSITORY)
    private readonly identityRepository: IdentityRepository,
    private readonly eventEmitter: EventEmitter2,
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

    // Emit event for auto-starting the task (decoupled from TaskExecutorService)
    this.eventEmitter.emit(
      TaskCreatedEvent.eventName,
      new TaskCreatedEvent(newTask.id, true),
    );

    console.log(
      `[ReportToCallbackHandler] Emitted ${TaskCreatedEvent.eventName} for task ${newTask.id.value} (auto-start: true)`,
    );

    return {
      success: true,
      callbackId: callback.id.value,
      callbackType: 'report_to',
      message: `Created and queued task for identity ${targetIdentity.name.value}`,
      createdTaskId: newTask.id.value,
    };
  }
}
