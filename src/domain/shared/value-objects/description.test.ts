import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { Description } from './description.js';

describe('Description', () => {
  describe('create', () => {
    it('should create valid description', () => {
      const result = Description.create('A valid description');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('A valid description');
      }
    });

    it('should trim whitespace', () => {
      const result = Description.create('  description  ');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('description');
      }
    });

    it('should allow special characters', () => {
      const result = Description.create('Description with @#$% symbols!');
      expect(isOk(result)).toBe(true);
    });

    it('should allow multi-line descriptions', () => {
      const result = Description.create('Line 1\nLine 2\nLine 3');
      expect(isOk(result)).toBe(true);
    });

    it('should reject empty string', () => {
      const result = Description.create('');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should reject whitespace-only string', () => {
      const result = Description.create('   ');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should reject description exceeding max length', () => {
      const result = Description.create('a'.repeat(1001));
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should allow description at max length', () => {
      const result = Description.create('a'.repeat(1000));
      expect(isOk(result)).toBe(true);
    });
  });

  describe('toString', () => {
    it('should return the description value', () => {
      const result = Description.create('Test description');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('Test description');
      }
    });
  });
});
