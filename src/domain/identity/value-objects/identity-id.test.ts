import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { IdentityId } from './identity-id.js';

describe('IdentityId', () => {
  describe('create', () => {
    it('should create valid IdentityId', () => {
      const result = IdentityId.create('550e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('550e8400-e29b-41d4-a716-446655440000');
      }
    });

    it('should reject invalid UUID', () => {
      const result = IdentityId.create('invalid');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate valid UUID v4', () => {
      const id = IdentityId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });
  });
});
