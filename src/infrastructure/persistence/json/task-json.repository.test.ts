import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CallbackMergeStrategy } from '../../../domain/callback/value-objects/callback-merge-strategy.js';
import { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import { SessionId } from '../../../domain/session/value-objects/session-id.js';
import { isOk } from '../../../domain/shared/result.js';
import { Name } from '../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../domain/shared/value-objects/prompt-content.js';
import { Task, type TaskProps } from '../../../domain/task/task.aggregate.js';
import { TaskId } from '../../../domain/task/value-objects/task-id.js';
import { TaskPriority } from '../../../domain/task/value-objects/task-priority.js';
import { TaskResultFormat } from '../../../domain/task/value-objects/task-result-format.js';
import { TaskStatus } from '../../../domain/task/value-objects/task-status.js';
import { TaskJsonRepository } from './task-json.repository.js';

function createTestTaskProps(overrides?: Partial<TaskProps>): TaskProps {
  const titleResult = Name.create('testTask', 'title');
  const promptResult = PromptContent.create('Test task prompt', 'prompt');

  if (!isOk(titleResult) || !isOk(promptResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: TaskId.generate(),
    title: titleResult.value,
    prompt: promptResult.value,
    status: TaskStatus.pending(),
    priority: TaskPriority.default(),
    resultFormat: TaskResultFormat.default(),
    identityRef: IdentityId.generate(),
    sessionRef: undefined,
    result: undefined,
    error: undefined,
    createdAt: new Date(),
    startedAt: undefined,
    completedAt: undefined,
    callbacks: [],
    callbackMergeStrategy: CallbackMergeStrategy.default(),
    sourceTaskId: undefined,
    chainDepth: 0,
    ...overrides,
  };
}

describe('TaskJsonRepository', () => {
  let tempDir: string;
  let repository: TaskJsonRepository;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'task-repo-test-'));
    repository = new TaskJsonRepository(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('save and findById', () => {
    it('should save and retrieve a task', async () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(task.id.value);
      expect(retrieved?.title.value).toBe(task.title.value);
      expect(retrieved?.prompt.value).toBe(task.prompt.value);
      expect(retrieved?.status.value).toBe(task.status.value);
      expect(retrieved?.priority.value).toBe(task.priority.value);
    });

    it('should save task with session ref', async () => {
      const sessionId = SessionId.generate();
      const props = createTestTaskProps({
        status: TaskStatus.inProgress(),
        sessionRef: sessionId,
        startedAt: new Date(),
      });

      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.sessionRef?.value).toBe(sessionId.value);
    });

    it('should save task with result', async () => {
      const props = createTestTaskProps({
        status: TaskStatus.completed(),
        result: 'Task completed successfully',
        completedAt: new Date(),
      });

      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.result).toBe('Task completed successfully');
    });

    it('should save task with error', async () => {
      const props = createTestTaskProps({
        status: TaskStatus.failed(),
        error: 'Task failed with error',
        completedAt: new Date(),
      });

      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.error).toBe('Task failed with error');
    });

    it('should return null for non-existent task', async () => {
      const nonExistentId = TaskId.generate();
      const retrieved = await repository.findById(nonExistentId);
      expect(retrieved).toBeNull();
    });
  });

  describe('findByIdentityId', () => {
    it('should find tasks by identity id', async () => {
      const identityId = IdentityId.generate();

      const props1 = createTestTaskProps({ identityRef: identityId });
      const props2 = createTestTaskProps({ identityRef: identityId });
      const props3 = createTestTaskProps(); // Different identity

      const task1Result = Task.create(props1);
      const task2Result = Task.create(props2);
      const task3Result = Task.create(props3);
      expect(isOk(task1Result) && isOk(task2Result) && isOk(task3Result)).toBe(
        true,
      );
      if (!isOk(task1Result) || !isOk(task2Result) || !isOk(task3Result))
        return;

      await repository.save(task1Result.value);
      await repository.save(task2Result.value);
      await repository.save(task3Result.value);

      const retrieved = await repository.findByIdentityId(identityId);
      expect(retrieved).toHaveLength(2);
    });

    it('should return empty array for identity with no tasks', async () => {
      const identityId = IdentityId.generate();
      const retrieved = await repository.findByIdentityId(identityId);
      expect(retrieved).toHaveLength(0);
    });
  });

  describe('findByStatus', () => {
    it('should find tasks by status', async () => {
      const props1 = createTestTaskProps({ status: TaskStatus.pending() });
      const props2 = createTestTaskProps({ status: TaskStatus.pending() });
      const props3 = createTestTaskProps({ status: TaskStatus.completed() });

      const task1Result = Task.create(props1);
      const task2Result = Task.create(props2);
      const task3Result = Task.create(props3);
      expect(isOk(task1Result) && isOk(task2Result) && isOk(task3Result)).toBe(
        true,
      );
      if (!isOk(task1Result) || !isOk(task2Result) || !isOk(task3Result))
        return;

      await repository.save(task1Result.value);
      await repository.save(task2Result.value);
      await repository.save(task3Result.value);

      const pendingTasks = await repository.findByStatus('pending');
      expect(pendingTasks).toHaveLength(2);

      const completedTasks = await repository.findByStatus('completed');
      expect(completedTasks).toHaveLength(1);
    });
  });

  describe('findByIdentityIdAndStatus', () => {
    it('should find tasks by identity and status', async () => {
      const identityId = IdentityId.generate();

      const props1 = createTestTaskProps({
        identityRef: identityId,
        status: TaskStatus.pending(),
      });
      const props2 = createTestTaskProps({
        identityRef: identityId,
        status: TaskStatus.inProgress(),
      });
      const props3 = createTestTaskProps({
        status: TaskStatus.pending(),
      }); // Different identity

      const task1Result = Task.create(props1);
      const task2Result = Task.create(props2);
      const task3Result = Task.create(props3);
      expect(isOk(task1Result) && isOk(task2Result) && isOk(task3Result)).toBe(
        true,
      );
      if (!isOk(task1Result) || !isOk(task2Result) || !isOk(task3Result))
        return;

      await repository.save(task1Result.value);
      await repository.save(task2Result.value);
      await repository.save(task3Result.value);

      const retrieved = await repository.findByIdentityIdAndStatus(
        identityId,
        'pending',
      );
      expect(retrieved).toHaveLength(1);
    });
  });

  describe('findAll', () => {
    it('should return all tasks', async () => {
      const props1 = createTestTaskProps();
      const title2Result = Name.create('testTask2', 'title');
      expect(isOk(title2Result)).toBe(true);
      if (!isOk(title2Result)) return;

      const props2 = createTestTaskProps({ title: title2Result.value });

      const task1Result = Task.create(props1);
      const task2Result = Task.create(props2);
      expect(isOk(task1Result) && isOk(task2Result)).toBe(true);
      if (!isOk(task1Result) || !isOk(task2Result)) return;

      await repository.save(task1Result.value);
      await repository.save(task2Result.value);

      const allTasks = await repository.findAll();
      expect(allTasks).toHaveLength(2);
    });

    it('should return empty array when no tasks exist', async () => {
      const allTasks = await repository.findAll();
      expect(allTasks).toHaveLength(0);
    });
  });

  describe('delete', () => {
    it('should delete a task', async () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      let retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();

      await repository.delete(task.id);

      retrieved = await repository.findById(task.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('update', () => {
    it('should update existing task', async () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const sessionId = SessionId.generate();
      const startResult = task.start(sessionId);
      expect(isOk(startResult)).toBe(true);
      if (!isOk(startResult)) return;

      const startedTask = startResult.value;
      await repository.save(startedTask);

      const retrieved = await repository.findById(task.id);
      expect(retrieved?.status.isInProgress).toBe(true);
      expect(retrieved?.sessionRef?.value).toBe(sessionId.value);
    });
  });

  describe('date serialization', () => {
    it('should preserve date values', async () => {
      const now = new Date();
      const props = createTestTaskProps({
        createdAt: now,
      });

      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      await repository.save(task);

      const retrieved = await repository.findById(task.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.createdAt.toISOString()).toBe(now.toISOString());
    });
  });
});
