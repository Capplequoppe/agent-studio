import { describe, expect, it } from 'vitest';
import { CallbackMergeStrategy } from '../callback/value-objects/callback-merge-strategy.js';
import { IdentityId } from '../identity/value-objects/identity-id.js';
import { SessionId } from '../session/value-objects/session-id.js';
import { isErr, isOk } from '../shared/result.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { Task, type TaskProps } from './task.aggregate.js';
import { TaskId } from './value-objects/task-id.js';
import { TaskPriority } from './value-objects/task-priority.js';
import { TaskResultFormat } from './value-objects/task-result-format.js';
import { TaskStatus } from './value-objects/task-status.js';

function createTestTaskProps(overrides?: Partial<TaskProps>): TaskProps {
  const now = new Date();
  const nameResult = Name.create('testTask', 'title');
  const promptResult = PromptContent.create('Test task prompt', 'prompt');

  if (!nameResult.ok || !promptResult.ok) {
    throw new Error('Failed to create test props');
  }

  return {
    id: TaskId.generate(),
    title: nameResult.value,
    prompt: promptResult.value,
    status: TaskStatus.pending(),
    priority: TaskPriority.default(),
    resultFormat: TaskResultFormat.default(),
    identityRef: IdentityId.generate(),
    sessionRef: undefined,
    result: undefined,
    error: undefined,
    createdAt: now,
    startedAt: undefined,
    completedAt: undefined,
    callbacks: [],
    callbackMergeStrategy: CallbackMergeStrategy.default(),
    sourceTaskId: undefined,
    chainDepth: 0,
    ...overrides,
  };
}

describe('Task', () => {
  describe('create', () => {
    it('should create a valid task', () => {
      const props = createTestTaskProps();
      const result = Task.create(props);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const task = result.value;
      expect(task.title.value).toBe('testTask');
      expect(task.prompt.value).toBe('Test task prompt');
      expect(task.status.isPending).toBe(true);
      expect(task.priority.value).toBe(5);
    });
  });

  describe('start', () => {
    it('should transition from pending to in_progress', () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const sessionRef = SessionId.generate();
      const startResult = task.start(sessionRef);

      expect(isOk(startResult)).toBe(true);
      if (!isOk(startResult)) return;

      const startedTask = startResult.value;
      expect(startedTask.status.isInProgress).toBe(true);
      expect(startedTask.sessionRef?.equals(sessionRef)).toBe(true);
      expect(startedTask.startedAt).toBeInstanceOf(Date);
    });

    it('should fail if task is not pending', () => {
      const props = createTestTaskProps({ status: TaskStatus.inProgress() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const sessionRef = SessionId.generate();
      const startResult = task.start(sessionRef);

      expect(isErr(startResult)).toBe(true);
      if (!isErr(startResult)) return;
      expect(startResult.error.ruleName).toBe('TaskCanOnlyStartFromPending');
    });

    it('should fail if task is completed', () => {
      const props = createTestTaskProps({ status: TaskStatus.completed() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const startResult = task.start(SessionId.generate());

      expect(isErr(startResult)).toBe(true);
    });
  });

  describe('complete', () => {
    it('should transition from in_progress to completed', () => {
      const props = createTestTaskProps({
        status: TaskStatus.inProgress(),
        sessionRef: SessionId.generate(),
        startedAt: new Date(),
      });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const completeResult = task.complete('Task executed successfully');

      expect(isOk(completeResult)).toBe(true);
      if (!isOk(completeResult)) return;

      const completedTask = completeResult.value;
      expect(completedTask.status.isCompleted).toBe(true);
      expect(completedTask.result).toBe('Task executed successfully');
      expect(completedTask.completedAt).toBeInstanceOf(Date);
    });

    it('should fail if task is not in_progress', () => {
      const props = createTestTaskProps({ status: TaskStatus.pending() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const completeResult = task.complete('Result');

      expect(isErr(completeResult)).toBe(true);
      if (!isErr(completeResult)) return;
      expect(completeResult.error.ruleName).toBe(
        'TaskCanOnlyCompleteFromInProgress',
      );
    });

    it('should fail if task is already completed', () => {
      const props = createTestTaskProps({ status: TaskStatus.completed() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const completeResult = task.complete('Result');

      expect(isErr(completeResult)).toBe(true);
    });
  });

  describe('fail', () => {
    it('should transition from in_progress to failed', () => {
      const props = createTestTaskProps({
        status: TaskStatus.inProgress(),
        sessionRef: SessionId.generate(),
        startedAt: new Date(),
      });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const failResult = task.fail('Task execution failed');

      expect(isOk(failResult)).toBe(true);
      if (!isOk(failResult)) return;

      const failedTask = failResult.value;
      expect(failedTask.status.isFailed).toBe(true);
      expect(failedTask.error).toBe('Task execution failed');
      expect(failedTask.completedAt).toBeInstanceOf(Date);
    });

    it('should fail if task is not in_progress', () => {
      const props = createTestTaskProps({ status: TaskStatus.pending() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const failResult = task.fail('Error');

      expect(isErr(failResult)).toBe(true);
      if (!isErr(failResult)) return;
      expect(failResult.error.ruleName).toBe('TaskCanOnlyFailFromInProgress');
    });
  });

  describe('cancel', () => {
    it('should transition from pending to cancelled', () => {
      const props = createTestTaskProps({ status: TaskStatus.pending() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const cancelResult = task.cancel();

      expect(isOk(cancelResult)).toBe(true);
      if (!isOk(cancelResult)) return;

      const cancelledTask = cancelResult.value;
      expect(cancelledTask.status.isCancelled).toBe(true);
      expect(cancelledTask.completedAt).toBeInstanceOf(Date);
    });

    it('should transition from in_progress to cancelled', () => {
      const props = createTestTaskProps({
        status: TaskStatus.inProgress(),
        sessionRef: SessionId.generate(),
        startedAt: new Date(),
      });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const cancelResult = task.cancel();

      expect(isOk(cancelResult)).toBe(true);
      if (!isOk(cancelResult)) return;

      expect(cancelResult.value.status.isCancelled).toBe(true);
    });

    it('should fail if task is completed', () => {
      const props = createTestTaskProps({ status: TaskStatus.completed() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const cancelResult = task.cancel();

      expect(isErr(cancelResult)).toBe(true);
      if (!isErr(cancelResult)) return;
      expect(cancelResult.error.ruleName).toBe('TaskCannotBeCancelled');
    });

    it('should fail if task is already cancelled', () => {
      const props = createTestTaskProps({ status: TaskStatus.cancelled() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const cancelResult = task.cancel();

      expect(isErr(cancelResult)).toBe(true);
    });
  });

  describe('update', () => {
    it('should update title when pending', () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const newTitleResult = Name.create('updatedTask', 'title');
      expect(isOk(newTitleResult)).toBe(true);
      if (!isOk(newTitleResult)) return;

      const task = taskResult.value;
      const updateResult = task.update({ title: newTitleResult.value });

      expect(isOk(updateResult)).toBe(true);
      if (!isOk(updateResult)) return;

      expect(updateResult.value.title.value).toBe('updatedTask');
    });

    it('should update priority when pending', () => {
      const props = createTestTaskProps();
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const updateResult = task.update({ priority: TaskPriority.high() });

      expect(isOk(updateResult)).toBe(true);
      if (!isOk(updateResult)) return;

      expect(updateResult.value.priority.value).toBe(10);
    });

    it('should fail to update if not pending', () => {
      const props = createTestTaskProps({ status: TaskStatus.inProgress() });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const newTitleResult = Name.create('updatedTask', 'title');
      expect(isOk(newTitleResult)).toBe(true);
      if (!isOk(newTitleResult)) return;

      const task = taskResult.value;
      const updateResult = task.update({ title: newTitleResult.value });

      expect(isErr(updateResult)).toBe(true);
      if (!isErr(updateResult)) return;
      expect(updateResult.error.ruleName).toBe(
        'TaskCanOnlyBeUpdatedWhenPending',
      );
    });
  });

  describe('properties', () => {
    it('should preserve all properties through transitions', () => {
      const identityRef = IdentityId.generate();
      const props = createTestTaskProps({ identityRef });
      const taskResult = Task.create(props);
      expect(isOk(taskResult)).toBe(true);
      if (!isOk(taskResult)) return;

      const task = taskResult.value;
      const sessionRef = SessionId.generate();
      const startResult = task.start(sessionRef);
      expect(isOk(startResult)).toBe(true);
      if (!isOk(startResult)) return;

      const startedTask = startResult.value;
      expect(startedTask.identityRef.equals(identityRef)).toBe(true);
      expect(startedTask.title.value).toBe('testTask');
      expect(startedTask.prompt.value).toBe('Test task prompt');
      expect(startedTask.priority.value).toBe(5);
    });
  });
});
