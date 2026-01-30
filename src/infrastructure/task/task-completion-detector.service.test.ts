import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionMessage } from '../../application/session/session.service.js';
import type { CompletionStrategy } from '../../application/task/completion-strategy.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import { SessionId } from '../../domain/session/value-objects/session-id.js';
import { ok } from '../../domain/shared/result.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import { CompletionSignal } from '../../domain/task/value-objects/completion-signal.js';
import { CompletionSignalType } from '../../domain/task/value-objects/completion-signal-type.js';
import { TaskId } from '../../domain/task/value-objects/task-id.js';
import { TaskStatus } from '../../domain/task/value-objects/task-status.js';
import { TaskCompletionDetectorService } from './task-completion-detector.service.js';

describe('TaskCompletionDetectorService', () => {
  let detector: TaskCompletionDetectorService;
  let mockTaskRepository: TaskRepository;
  let mockIdentityRepository: IdentityRepository;
  let mockStrategy: CompletionStrategy;
  let taskId: TaskId;
  let sessionId: SessionId;

  const createMessage = (
    type: SessionMessage['type'],
    content: string,
  ): SessionMessage => ({
    type,
    content,
    uuid: crypto.randomUUID(),
    sessionId: 'test-session',
    raw: null,
  });

  const createMockTask = (status: TaskStatus): Task =>
    ({
      id: taskId,
      status,
      complete: vi.fn().mockReturnValue(
        ok({
          id: taskId,
          status: TaskStatus.completed(),
        } as Task),
      ),
      fail: vi.fn().mockReturnValue(
        ok({
          id: taskId,
          status: TaskStatus.failed(),
        } as Task),
      ),
    }) as unknown as Task;

  beforeEach(() => {
    taskId = TaskId.generate();
    sessionId = SessionId.generate();

    mockTaskRepository = {
      findById: vi.fn(),
      findByIdentityId: vi.fn(),
      findByStatus: vi.fn(),
      findByIdentityIdAndStatus: vi.fn(),
      findBySessionRef: vi.fn(),
      findAll: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    mockIdentityRepository = {
      findById: vi.fn(),
      findByName: vi.fn(),
      findAll: vi.fn(),
      save: vi.fn(),
      delete: vi.fn(),
    };

    mockStrategy = {
      name: 'test_strategy',
      detect: vi.fn().mockReturnValue(null),
      reset: vi.fn(),
    };

    detector = new TaskCompletionDetectorService(
      mockTaskRepository,
      mockIdentityRepository,
      mockStrategy,
    );
  });

  describe('registerSession', () => {
    it('should register a session for monitoring', () => {
      detector.registerSession(taskId, sessionId);

      expect(detector.isSessionRegistered(sessionId)).toBe(true);
      expect(detector.getTaskIdForSession(sessionId)).toBe(taskId);
    });

    it('should overwrite existing registration', () => {
      const newTaskId = TaskId.generate();

      detector.registerSession(taskId, sessionId);
      detector.registerSession(newTaskId, sessionId);

      expect(detector.getTaskIdForSession(sessionId)).toBe(newTaskId);
    });
  });

  describe('unregisterSession', () => {
    it('should unregister a session', () => {
      detector.registerSession(taskId, sessionId);
      detector.unregisterSession(sessionId);

      expect(detector.isSessionRegistered(sessionId)).toBe(false);
      expect(detector.getTaskIdForSession(sessionId)).toBeNull();
    });

    it('should reset strategy on unregister', () => {
      detector.registerSession(taskId, sessionId);
      detector.unregisterSession(sessionId);

      expect(mockStrategy.reset).toHaveBeenCalled();
    });

    it('should handle unregistering non-existent session', () => {
      expect(() => detector.unregisterSession(sessionId)).not.toThrow();
    });
  });

  describe('isSessionRegistered', () => {
    it('should return true for registered session', () => {
      detector.registerSession(taskId, sessionId);
      expect(detector.isSessionRegistered(sessionId)).toBe(true);
    });

    it('should return false for unregistered session', () => {
      expect(detector.isSessionRegistered(sessionId)).toBe(false);
    });
  });

  describe('getTaskIdForSession', () => {
    it('should return task ID for registered session', () => {
      detector.registerSession(taskId, sessionId);
      expect(detector.getTaskIdForSession(sessionId)).toBe(taskId);
    });

    it('should return null for unregistered session', () => {
      expect(detector.getTaskIdForSession(sessionId)).toBeNull();
    });
  });

  describe('processMessage', () => {
    it('should return error for unregistered session', async () => {
      const message = createMessage('assistant', 'Hello');

      const result = await detector.processMessage(sessionId, message, false);

      expect(result.completed).toBe(false);
      expect(result.signal).toBeNull();
      expect(result.error).toContain('not registered');
    });

    it('should add message to history', async () => {
      detector.registerSession(taskId, sessionId);
      const message = createMessage('assistant', 'Hello');

      await detector.processMessage(sessionId, message, false);

      // Strategy should receive context with the message
      expect(mockStrategy.detect).toHaveBeenCalledWith(
        expect.objectContaining({
          message,
          messageHistory: [message],
        }),
      );
    });

    it('should not process when already completed', async () => {
      detector.registerSession(taskId, sessionId);

      // Trigger completion
      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'Done',
        'test',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(
        createMockTask(TaskStatus.inProgress()),
      );

      await detector.processMessage(
        sessionId,
        createMessage('result', 'Done'),
        false,
      );

      // Reset mock and try again
      vi.mocked(mockStrategy.detect).mockClear();

      const result = await detector.processMessage(
        sessionId,
        createMessage('assistant', 'More'),
        false,
      );

      expect(result.completed).toBe(true);
      expect(mockStrategy.detect).not.toHaveBeenCalled();
    });

    it('should complete task on success signal', async () => {
      detector.registerSession(taskId, sessionId);

      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'Task completed',
        'result_strategy',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);

      const mockTask = createMockTask(TaskStatus.inProgress());
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(mockTask);

      const result = await detector.processMessage(
        sessionId,
        createMessage('result', 'Done'),
        false,
      );

      expect(result.completed).toBe(true);
      expect(result.signal).toBe(signal);
      expect(mockTask.complete).toHaveBeenCalledWith('Task completed');
      expect(mockTaskRepository.save).toHaveBeenCalled();
    });

    it('should fail task on error signal', async () => {
      detector.registerSession(taskId, sessionId);

      const signal = CompletionSignal.create(
        CompletionSignalType.error(),
        'Something went wrong',
        'error_strategy',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);

      const mockTask = createMockTask(TaskStatus.inProgress());
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(mockTask);

      const result = await detector.processMessage(
        sessionId,
        createMessage('error', 'Error'),
        false,
      );

      expect(result.completed).toBe(true);
      expect(result.signal).toBe(signal);
      expect(mockTask.fail).toHaveBeenCalledWith('Something went wrong');
      expect(mockTaskRepository.save).toHaveBeenCalled();
    });

    it('should return error when task not found', async () => {
      detector.registerSession(taskId, sessionId);

      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'Done',
        'test',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(null);

      const result = await detector.processMessage(
        sessionId,
        createMessage('result', 'Done'),
        false,
      );

      expect(result.completed).toBe(true);
      expect(result.error).toContain('not found');
    });

    it('should skip state transition for non-in-progress task', async () => {
      detector.registerSession(taskId, sessionId);

      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'Done',
        'test',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);

      const mockTask = createMockTask(TaskStatus.completed());
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(mockTask);

      const result = await detector.processMessage(
        sessionId,
        createMessage('result', 'Done'),
        false,
      );

      expect(result.completed).toBe(true);
      expect(mockTask.complete).not.toHaveBeenCalled();
      expect(mockTask.fail).not.toHaveBeenCalled();
    });
  });

  describe('handleStreamEnd', () => {
    it('should return error for unregistered session', async () => {
      const result = await detector.handleStreamEnd(sessionId);

      expect(result.completed).toBe(false);
      expect(result.error).toContain('not registered');
    });

    it('should not process when already completed', async () => {
      detector.registerSession(taskId, sessionId);

      // First, trigger completion
      const signal = CompletionSignal.create(
        CompletionSignalType.resultMessage(),
        'Done',
        'test',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(
        createMockTask(TaskStatus.inProgress()),
      );

      await detector.processMessage(
        sessionId,
        createMessage('result', 'Done'),
        false,
      );

      // Reset and try stream end
      vi.mocked(mockStrategy.detect).mockClear();

      const result = await detector.handleStreamEnd(sessionId);

      expect(result.completed).toBe(true);
      expect(mockStrategy.detect).not.toHaveBeenCalled();
    });

    it('should detect completion on stream end', async () => {
      detector.registerSession(taskId, sessionId);

      // Add a message first
      vi.mocked(mockStrategy.detect).mockReturnValue(null);
      await detector.processMessage(
        sessionId,
        createMessage('assistant', 'Working'),
        false,
      );

      // Now simulate stream end triggering completion
      const signal = CompletionSignal.create(
        CompletionSignalType.streamEnd(),
        'Final content',
        'stream_end',
      );
      vi.mocked(mockStrategy.detect).mockReturnValue(signal);
      vi.mocked(mockTaskRepository.findById).mockResolvedValue(
        createMockTask(TaskStatus.inProgress()),
      );

      const result = await detector.handleStreamEnd(sessionId);

      expect(result.completed).toBe(true);
      expect(result.signal?.typeValue).toBe('stream_end');
    });

    it('should call strategy with isStreamEnd true', async () => {
      detector.registerSession(taskId, sessionId);

      await detector.handleStreamEnd(sessionId);

      expect(mockStrategy.detect).toHaveBeenCalledWith(
        expect.objectContaining({
          isStreamEnd: true,
        }),
      );
    });
  });
});
