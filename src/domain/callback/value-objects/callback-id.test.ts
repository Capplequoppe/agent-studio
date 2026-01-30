import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { CallbackId } from './callback-id.js';

describe('CallbackId', () => {
  describe('generate', () => {
    it('should generate a valid UUID', () => {
      const id = CallbackId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    });

    it('should generate unique IDs', () => {
      const id1 = CallbackId.generate();
      const id2 = CallbackId.generate();
      expect(id1.value).not.toBe(id2.value);
    });
  });

  describe('create', () => {
    it('should create from valid UUID string', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result = CallbackId.create(uuid);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(uuid);
      }
    });

    it('should fail for invalid UUID format', () => {
      const result = CallbackId.create('invalid-id');

      expect(isOk(result)).toBe(false);
    });

    it('should fail for empty string', () => {
      const result = CallbackId.create('');

      expect(isOk(result)).toBe(false);
    });
  });

  describe('equals', () => {
    it('should return true for same ID', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result1 = CallbackId.create(uuid);
      const result2 = CallbackId.create(uuid);

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for different IDs', () => {
      const id1 = CallbackId.generate();
      const id2 = CallbackId.generate();

      expect(id1.equals(id2)).toBe(false);
    });
  });
});
