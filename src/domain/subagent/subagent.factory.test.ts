import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { Model } from '../shared/value-objects/model.js';
import { PermissionMode } from '../shared/value-objects/permission-mode.js';
import { SkillId } from '../skill/value-objects/skill-id.js';
import { createSubAgent } from './subagent.factory.js';

describe('createSubAgent', () => {
  it('should create subagent from raw input', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.name.value).toBe('myAgent');
      expect(result.value.description.value).toBe('My agent description');
      expect(result.value.content.value).toBe('Agent content');
    }
  });

  it('should create subagent with specific ID', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const result = createSubAgent({
      id,
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id.value).toBe(id);
    }
  });

  it('should create subagent with allowed tools', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      allowedTools: ['Read', 'Write'],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.allowedTools?.tools).toEqual(['Read', 'Write']);
    }
  });

  it('should create subagent with disallowed tools', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      disallowedTools: ['Bash'],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.disallowedTools?.tools).toEqual(['Bash']);
    }
  });

  it('should create subagent with model', () => {
    const modelResult = Model.create('opus');
    expect(isOk(modelResult)).toBe(true);
    if (!isOk(modelResult)) return;

    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      model: modelResult.value,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.model?.name).toBe('opus');
    }
  });

  it('should create subagent with permission mode', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      permissionMode: PermissionMode.acceptEdits(),
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.permissionMode?.value).toBe('acceptEdits');
    }
  });

  it('should create subagent with skill references', () => {
    const skillId = SkillId.generate();

    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      skillRefs: [skillId],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.hasSkillRef(skillId)).toBe(true);
    }
  });

  it('should reject invalid name', () => {
    const result = createSubAgent({
      name: '123invalid',
      description: 'My agent description',
      content: 'Agent content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty description', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: '',
      content: 'Agent content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty content', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: '',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject tool conflict', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      allowedTools: ['Read', 'Write'],
      disallowedTools: ['Write'],
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject bypassPermissions without model', () => {
    const result = createSubAgent({
      name: 'myAgent',
      description: 'My agent description',
      content: 'Agent content',
      permissionMode: PermissionMode.bypassPermissions(),
    });

    expect(isErr(result)).toBe(true);
  });
});
