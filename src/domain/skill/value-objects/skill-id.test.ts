import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { SkillId } from './skill-id.js';

describe('SkillId', () => {
  describe('create', () => {
    it('should create valid SkillId', () => {
      const result = SkillId.create('550e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('550e8400-e29b-41d4-a716-446655440000');
      }
    });

    it('should reject invalid UUID', () => {
      const result = SkillId.create('invalid');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate valid UUID v4', () => {
      const id = SkillId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });
  });
});
