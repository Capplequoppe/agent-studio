import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { TaskExecutorService } from '../../application/task/task-executor.service.js';
import { TaskCreatedEvent } from '../../domain/task/events/index.js';
import { TASK_EXECUTOR_SERVICE } from './task.constants.js';

@Injectable()
export class TaskEventListener {
  constructor(
    @Inject(TASK_EXECUTOR_SERVICE)
    private readonly taskExecutor: TaskExecutorService,
  ) {}

  @OnEvent(TaskCreatedEvent.eventName, { async: true })
  async handleTaskCreated(event: TaskCreatedEvent): Promise<void> {
    if (!event.autoStart) {
      return;
    }

    console.log(`[TaskEventListener] Auto-starting task ${event.taskId.value}`);

    try {
      const result = await this.taskExecutor.startTask(event.taskId);

      if (result && 'type' in result && 'message' in result) {
        console.error(
          `[TaskEventListener] Failed to auto-start task ${event.taskId.value}: ${result.message}`,
        );
      } else {
        console.log(
          `[TaskEventListener] Task ${event.taskId.value} started successfully`,
        );
      }
    } catch (err) {
      console.error(
        `[TaskEventListener] Error auto-starting task ${event.taskId.value}:`,
        err,
      );
    }
  }
}
