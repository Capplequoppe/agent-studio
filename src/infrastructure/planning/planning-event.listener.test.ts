import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkItemTaskBridge } from '../../application/planning/work-item-task-bridge.js';
import {
  TaskCompletedEvent,
  TaskFailedEvent,
} from '../../domain/task/events/index.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import { TaskId } from '../../domain/task/value-objects/task-id.js';
import { PlanningEventListener } from './planning-event.listener.js';

describe('PlanningEventListener', () => {
  let listener: PlanningEventListener;
  let mockBridge: WorkItemTaskBridge;
  let testTaskId: TaskId;
  let mockTask: Task;

  beforeEach(() => {
    testTaskId = TaskId.generate();
    mockTask = { id: testTaskId } as Task;

    mockBridge = {
      startWorkItem: vi.fn(),
      handleTaskCompleted: vi.fn().mockResolvedValue(undefined),
      handleTaskFailed: vi.fn().mockResolvedValue(undefined),
    };

    listener = new PlanningEventListener(mockBridge);
  });

  describe('handleTaskCompleted', () => {
    it('should delegate task completed to bridge', async () => {
      const event = new TaskCompletedEvent(mockTask, 'Task completed');

      await listener.handleTaskCompleted(event);

      expect(mockBridge.handleTaskCompleted).toHaveBeenCalledWith(
        testTaskId,
        'Task completed',
      );
    });

    it('should handle bridge errors gracefully', async () => {
      const event = new TaskCompletedEvent(mockTask, 'Task completed');
      vi.mocked(mockBridge.handleTaskCompleted).mockRejectedValue(
        new Error('Bridge error'),
      );

      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      // Should not throw
      await listener.handleTaskCompleted(event);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          '[PlanningEventListener] Error handling TaskCompletedEvent',
        ),
        expect.any(Error),
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('handleTaskFailed', () => {
    it('should delegate task failed to bridge', async () => {
      const event = new TaskFailedEvent(mockTask, 'Task failed');

      await listener.handleTaskFailed(event);

      expect(mockBridge.handleTaskFailed).toHaveBeenCalledWith(
        testTaskId,
        'Task failed',
      );
    });

    it('should handle bridge errors gracefully', async () => {
      const event = new TaskFailedEvent(mockTask, 'Task failed');
      vi.mocked(mockBridge.handleTaskFailed).mockRejectedValue(
        new Error('Bridge error'),
      );

      const consoleErrorSpy = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      // Should not throw
      await listener.handleTaskFailed(event);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          '[PlanningEventListener] Error handling TaskFailedEvent',
        ),
        expect.any(Error),
      );

      consoleErrorSpy.mockRestore();
    });
  });
});
