import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { WorkItemId } from './work-item-id.js';

describe('WorkItemId', () => {
  describe('create', () => {
    it('should create valid UUID', () => {
      const result = WorkItemId.create('550e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('550e8400-e29b-41d4-a716-446655440000');
      }
    });

    it('should reject empty string', () => {
      const result = WorkItemId.create('');
      expect(isErr(result)).toBe(true);
    });

    it('should reject non-UUID format', () => {
      const result = WorkItemId.create('not-a-uuid');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate valid UUID v4', () => {
      const id = WorkItemId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it('should generate unique IDs', () => {
      const id1 = WorkItemId.generate();
      const id2 = WorkItemId.generate();
      expect(id1.value).not.toBe(id2.value);
    });
  });

  describe('equals', () => {
    it('should return true for same ID value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result1 = WorkItemId.create(uuid);
      const result2 = WorkItemId.create(uuid);
      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for different ID values', () => {
      const result1 = WorkItemId.create('550e8400-e29b-41d4-a716-446655440000');
      const result2 = WorkItemId.create('660e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false);
      }
    });
  });

  describe('toString', () => {
    it('should return the UUID string', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result = WorkItemId.create(uuid);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe(uuid);
      }
    });
  });
});
