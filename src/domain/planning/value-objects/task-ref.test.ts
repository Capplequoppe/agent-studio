import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { TaskRef } from './task-ref.js';

describe('TaskRef', () => {
  describe('create', () => {
    it('should create from valid UUID', () => {
      const result = TaskRef.create('550e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('550e8400-e29b-41d4-a716-446655440000');
      }
    });

    it('should reject empty string', () => {
      const result = TaskRef.create('');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });

    it('should accept non-UUID format strings', () => {
      const result = TaskRef.create('some-opaque-reference');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('some-opaque-reference');
      }
    });

    it('should reject whitespace-only string', () => {
      const result = TaskRef.create('   ');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('fromString', () => {
    it('should create from valid string', () => {
      const result = TaskRef.fromString('550e8400-e29b-41d4-a716-446655440000');
      expect(isOk(result)).toBe(true);
    });

    it('should reject empty string', () => {
      const result = TaskRef.fromString('');
      expect(isErr(result)).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for same value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const r1 = TaskRef.create(uuid);
      const r2 = TaskRef.create(uuid);
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(true);
      }
    });

    it('should return false for different values', () => {
      const r1 = TaskRef.create('550e8400-e29b-41d4-a716-446655440000');
      const r2 = TaskRef.create('660e8400-e29b-41d4-a716-446655440000');
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(false);
      }
    });
  });

  describe('toString', () => {
    it('should return the UUID string', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      const result = TaskRef.create(uuid);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe(uuid);
      }
    });
  });
});
