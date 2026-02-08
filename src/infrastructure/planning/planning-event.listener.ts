import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { WorkItemTaskBridge } from '../../application/planning/work-item-task-bridge.js';
import {
  TaskCompletedEvent,
  TaskFailedEvent,
} from '../../domain/task/events/index.js';
import { WORK_ITEM_TASK_BRIDGE } from './planning.constants.js';

@Injectable()
export class PlanningEventListener {
  constructor(
    @Inject(WORK_ITEM_TASK_BRIDGE)
    private readonly bridge: WorkItemTaskBridge,
  ) {}

  @OnEvent(TaskCompletedEvent.eventName, { async: true })
  async handleTaskCompleted(event: TaskCompletedEvent): Promise<void> {
    try {
      await this.bridge.handleTaskCompleted(event.task.id, event.result);
    } catch (error) {
      console.error(
        `[PlanningEventListener] Error handling TaskCompletedEvent for task ${event.task.id.value}:`,
        error,
      );
    }
  }

  @OnEvent(TaskFailedEvent.eventName, { async: true })
  async handleTaskFailed(event: TaskFailedEvent): Promise<void> {
    try {
      await this.bridge.handleTaskFailed(event.task.id, event.error);
    } catch (error) {
      console.error(
        `[PlanningEventListener] Error handling TaskFailedEvent for task ${event.task.id.value}:`,
        error,
      );
    }
  }
}
