import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { Model } from './model.js';

describe('Model', () => {
  describe('create', () => {
    it('should create valid model with name only', () => {
      const result = Model.create('sonnet');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name).toBe('sonnet');
        expect(result.value.version).toBeUndefined();
      }
    });

    it('should create valid model with version', () => {
      const result = Model.create('opus', '1.0.0');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name).toBe('opus');
        expect(result.value.version).toBe('1.0.0');
      }
    });

    it('should accept inherit model', () => {
      const result = Model.create('inherit');
      expect(isOk(result)).toBe(true);
    });

    it('should accept haiku model', () => {
      const result = Model.create('haiku');
      expect(isOk(result)).toBe(true);
    });

    it('should reject invalid model name', () => {
      const result = Model.create('invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });

    it('should reject invalid version format', () => {
      const result = Model.create('sonnet', 'invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });

    it('should accept semver with prerelease', () => {
      const result = Model.create('opus', '1.0.0-beta.1');
      expect(isOk(result)).toBe(true);
    });

    it('should accept semver with build metadata', () => {
      const result = Model.create('opus', '1.0.0+build.123');
      expect(isOk(result)).toBe(true);
    });
  });

  describe('factory methods', () => {
    it('should create inherit model', () => {
      const model = Model.inherit();
      expect(model.name).toBe('inherit');
    });

    it('should create sonnet model', () => {
      const result = Model.sonnet();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name).toBe('sonnet');
      }
    });

    it('should create opus model with version', () => {
      const result = Model.opus('2.0.0');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name).toBe('opus');
        expect(result.value.version).toBe('2.0.0');
      }
    });

    it('should create haiku model', () => {
      const result = Model.haiku();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name).toBe('haiku');
      }
    });
  });

  describe('toString', () => {
    it('should return name only when no version', () => {
      const result = Model.create('sonnet');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('sonnet');
      }
    });

    it('should return name@version when version present', () => {
      const result = Model.create('opus', '1.0.0');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('opus@1.0.0');
      }
    });
  });
});
