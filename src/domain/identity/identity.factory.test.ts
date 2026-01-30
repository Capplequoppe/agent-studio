import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { SkillId } from '../skill/value-objects/skill-id.js';
import { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { createIdentity } from './identity.factory.js';

describe('createIdentity', () => {
  it('should create identity from raw input', () => {
    const result = createIdentity({
      name: 'myIdentity',
      description: 'My identity description',
      content: 'Identity content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.name.value).toBe('myIdentity');
      expect(result.value.description.value).toBe('My identity description');
      expect(result.value.content.value).toBe('Identity content');
    }
  });

  it('should create identity with specific ID', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    const result = createIdentity({
      id,
      name: 'myIdentity',
      description: 'My identity description',
      content: 'Identity content',
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id.value).toBe(id);
    }
  });

  it('should create identity with subagent references', () => {
    const subAgentId = SubAgentId.generate();

    const result = createIdentity({
      name: 'myIdentity',
      description: 'My identity description',
      content: 'Identity content',
      subAgentRefs: [subAgentId],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.hasSubAgentRef(subAgentId)).toBe(true);
    }
  });

  it('should create identity with skill references', () => {
    const skillId = SkillId.generate();

    const result = createIdentity({
      name: 'myIdentity',
      description: 'My identity description',
      content: 'Identity content',
      skillRefs: [skillId],
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.hasSkillRef(skillId)).toBe(true);
    }
  });

  it('should reject invalid name', () => {
    const result = createIdentity({
      name: '123invalid',
      description: 'My identity description',
      content: 'Identity content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty description', () => {
    const result = createIdentity({
      name: 'myIdentity',
      description: '',
      content: 'Identity content',
    });

    expect(isErr(result)).toBe(true);
  });

  it('should reject empty content', () => {
    const result = createIdentity({
      name: 'myIdentity',
      description: 'My identity description',
      content: '',
    });

    expect(isErr(result)).toBe(true);
  });
});
