import { describe, expect, it } from 'vitest';
import type { InvalidIdError } from '../errors/domain-errors.js';
import type { Result } from '../result.js';
import { isErr, isOk } from '../result.js';
import { EntityId } from './entity-id.js';

class TestEntityId extends EntityId<string> {
  private constructor(value: string) {
    super({ value });
  }

  static create(value: string): Result<TestEntityId, InvalidIdError> {
    const validationResult = EntityId.validate(value, 'TestEntityId');
    if (!validationResult.ok) {
      return validationResult;
    }
    return { ok: true, value: new TestEntityId(value) };
  }

  static generate(): TestEntityId {
    return new TestEntityId(EntityId.generateUUID());
  }
}

describe('EntityId', () => {
  describe('create', () => {
    it('should create valid UUID', () => {
      const result = TestEntityId.create(
        '550e8400-e29b-41d4-a716-446655440000',
      );
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('550e8400-e29b-41d4-a716-446655440000');
      }
    });

    it('should reject empty string', () => {
      const result = TestEntityId.create('');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ID');
      }
    });

    it('should reject non-UUID format', () => {
      const result = TestEntityId.create('not-a-uuid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ID');
      }
    });

    it('should reject UUID v1 format', () => {
      const result = TestEntityId.create(
        '550e8400-e29b-11d4-a716-446655440000',
      );
      expect(isErr(result)).toBe(true);
    });
  });

  describe('generate', () => {
    it('should generate valid UUID v4', () => {
      const id = TestEntityId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it('should generate unique IDs', () => {
      const id1 = TestEntityId.generate();
      const id2 = TestEntityId.generate();
      expect(id1.value).not.toBe(id2.value);
    });
  });

  describe('equals', () => {
    it('should return true for same ID value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result1 = TestEntityId.create(uuid);
      const result2 = TestEntityId.create(uuid);
      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for different ID values', () => {
      const result1 = TestEntityId.create(
        '550e8400-e29b-41d4-a716-446655440000',
      );
      const result2 = TestEntityId.create(
        '660e8400-e29b-41d4-a716-446655440000',
      );
      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false);
      }
    });
  });

  describe('toString', () => {
    it('should return the UUID string', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result = TestEntityId.create(uuid);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe(uuid);
      }
    });
  });
});
