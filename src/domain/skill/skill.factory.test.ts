import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { Model } from '../shared/value-objects/model.js';
import { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { createSkill } from './skill.factory.js';

describe('createSkill', () => {
  it('should create skill from raw input', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.name.value).toBe('mySkill');
      expect(result.value.description.value).toBe('My skill description');
      expect(result.value.content.value).toBe('Skill content');
    }
  });

  it('should create skill with specific ID', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const result = createSkill({
      id,
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id.value).toBe(id);
    }
  });

  it('should create skill with context', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      context: 'Additional context',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.context?.value).toBe('Additional context');
    }
  });

  it('should create skill with allowed tools', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      allowedTools: ['Read', 'Write', 'Bash'],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.allowedTools?.tools).toEqual([
        'Read',
        'Write',
        'Bash',
      ]);
    }
  });

  it('should create skill with model', () => {
    const modelResult = Model.create('opus');
    expect(isOk(modelResult)).toBe(true);
    if (!isOk(modelResult)) return;

    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      model: modelResult.value,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.model?.name).toBe('opus');
    }
  });

  it('should create skill with agent reference', () => {
    const agentRef = SubAgentId.generate();

    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      agentRef,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.agentRef?.equals(agentRef)).toBe(true);
    }
  });

  it('should create user-invocable skill', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      userInvocable: true,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.userInvocable).toBe(true);
    }
  });

  it('should reject invalid name', () => {
    const result = createSkill({
      name: '123invalid',
      description: 'My skill description',
      content: 'Skill content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty description', () => {
    const result = createSkill({
      name: 'mySkill',
      description: '',
      content: 'Skill content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty content', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: '',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject duplicate tools', () => {
    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      allowedTools: ['Read', 'Read'],
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject skill with both agentRef and model', () => {
    const modelResult = Model.create('sonnet');
    expect(isOk(modelResult)).toBe(true);
    if (!isOk(modelResult)) return;

    const result = createSkill({
      name: 'mySkill',
      description: 'My skill description',
      content: 'Skill content',
      model: modelResult.value,
      agentRef: SubAgentId.generate(),
    });

    expect(isErr(result)).toBe(true);
  });
});
