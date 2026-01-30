import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { Name } from './name.js';

describe('Name', () => {
  describe('create', () => {
    it('should create valid name', () => {
      const result = Name.create('validName');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('validName');
      }
    });

    it('should allow underscores and hyphens', () => {
      const result = Name.create('valid_name-test');
      expect(isOk(result)).toBe(true);
    });

    it('should allow single character name', () => {
      const result = Name.create('a');
      expect(isOk(result)).toBe(true);
    });

    it('should trim whitespace', () => {
      const result = Name.create('  validName  ');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('validName');
      }
    });

    it('should reject empty string', () => {
      const result = Name.create('');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should reject name starting with number', () => {
      const result = Name.create('1invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });

    it('should reject name starting with underscore', () => {
      const result = Name.create('_invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });

    it('should reject name with special characters', () => {
      const result = Name.create('invalid@name');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });

    it('should reject name exceeding max length', () => {
      const result = Name.create('a'.repeat(101));
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });
  });

  describe('toString', () => {
    it('should return the name value', () => {
      const result = Name.create('testName');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('testName');
      }
    });
  });
});
