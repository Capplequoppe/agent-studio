import { describe, expect, it } from 'vitest';
import { IdentityId } from '../identity/value-objects/identity-id.js';
import { isErr, isOk } from '../shared/result.js';
import { createTask } from './task.factory.js';

describe('createTask', () => {
  const validIdentityRef = IdentityId.generate();

  it('should create task from raw input', () => {
    const result = createTask({
      title: 'myTask',
      prompt: 'Execute this task prompt',
      identityRef: validIdentityRef,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.title.value).toBe('myTask');
      expect(result.value.prompt.value).toBe('Execute this task prompt');
      expect(result.value.status.isPending).toBe(true);
      expect(result.value.priority.value).toBe(5); // default
      expect(result.value.identityRef.equals(validIdentityRef)).toBe(true);
    }
  });

  it('should create task with specific ID', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const result = createTask({
      id,
      title: 'myTask',
      prompt: 'Execute this task prompt',
      identityRef: validIdentityRef,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id.value).toBe(id);
    }
  });

  it('should create task with custom priority', () => {
    const result = createTask({
      title: 'highPriorityTask',
      prompt: 'Execute this urgent task',
      priority: 10,
      identityRef: validIdentityRef,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.priority.value).toBe(10);
      expect(result.value.priority.isHighPriority).toBe(true);
    }
  });

  it('should reject invalid title', () => {
    const result = createTask({
      title: '123invalid',
      prompt: 'Execute this task prompt',
      identityRef: validIdentityRef,
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty prompt', () => {
    const result = createTask({
      title: 'myTask',
      prompt: '',
      identityRef: validIdentityRef,
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject invalid priority', () => {
    const result = createTask({
      title: 'myTask',
      prompt: 'Execute this task prompt',
      priority: 11, // invalid: max is 10
      identityRef: validIdentityRef,
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject invalid ID format', () => {
    const result = createTask({
      id: 'invalid-uuid',
      title: 'myTask',
      prompt: 'Execute this task prompt',
      identityRef: validIdentityRef,
    });

    expect(isErr(result)).toBe(true);
  });

  it('should generate unique IDs when not provided', () => {
    const result1 = createTask({
      title: 'task1',
      prompt: 'Task 1 prompt',
      identityRef: validIdentityRef,
    });

    const result2 = createTask({
      title: 'task2',
      prompt: 'Task 2 prompt',
      identityRef: validIdentityRef,
    });

    expect(isOk(result1) && isOk(result2)).toBe(true);
    if (isOk(result1) && isOk(result2)) {
      expect(result1.value.id.value).not.toBe(result2.value.id.value);
    }
  });

  it('should initialize optional fields correctly', () => {
    const result = createTask({
      title: 'myTask',
      prompt: 'Execute this task prompt',
      identityRef: validIdentityRef,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.sessionRef).toBeUndefined();
      expect(result.value.result).toBeUndefined();
      expect(result.value.error).toBeUndefined();
      expect(result.value.startedAt).toBeUndefined();
      expect(result.value.completedAt).toBeUndefined();
      expect(result.value.createdAt).toBeInstanceOf(Date);
    }
  });
});
