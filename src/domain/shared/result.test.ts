import { describe, expect, it } from 'vitest';
import {
  combine,
  err,
  flatMap,
  isErr,
  isOk,
  map,
  ok,
  unwrap,
  unwrapOr,
} from './result.js';

describe('Result', () => {
  describe('ok', () => {
    it('should create an Ok result', () => {
      const result = ok(42);
      expect(result.ok).toBe(true);
      expect(result.value).toBe(42);
    });
  });

  describe('err', () => {
    it('should create an Err result', () => {
      const result = err('error');
      expect(result.ok).toBe(false);
      expect(result.error).toBe('error');
    });
  });

  describe('isOk', () => {
    it('should return true for Ok', () => {
      expect(isOk(ok(42))).toBe(true);
    });

    it('should return false for Err', () => {
      expect(isOk(err('error'))).toBe(false);
    });
  });

  describe('isErr', () => {
    it('should return false for Ok', () => {
      expect(isErr(ok(42))).toBe(false);
    });

    it('should return true for Err', () => {
      expect(isErr(err('error'))).toBe(true);
    });
  });

  describe('unwrap', () => {
    it('should return value for Ok', () => {
      expect(unwrap(ok(42))).toBe(42);
    });

    it('should throw for Err', () => {
      expect(() => unwrap(err('error'))).toThrow('Attempted to unwrap an Err');
    });
  });

  describe('unwrapOr', () => {
    it('should return value for Ok', () => {
      expect(unwrapOr(ok(42), 0)).toBe(42);
    });

    it('should return default for Err', () => {
      expect(unwrapOr(err('error'), 0)).toBe(0);
    });
  });

  describe('map', () => {
    it('should transform Ok value', () => {
      const result = map(ok(21), (x) => x * 2);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBe(42);
      }
    });

    it('should pass through Err', () => {
      const result = map(err('error'), (x: number) => x * 2);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBe('error');
      }
    });
  });

  describe('flatMap', () => {
    it('should chain Ok results', () => {
      const result = flatMap(ok(21), (x) => ok(x * 2));
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBe(42);
      }
    });

    it('should short-circuit on Err', () => {
      const result = flatMap(ok(21), () => err('error'));
      expect(isErr(result)).toBe(true);
    });

    it('should pass through initial Err', () => {
      const result = flatMap(err('initial'), (x: number) => ok(x * 2));
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBe('initial');
      }
    });
  });

  describe('combine', () => {
    it('should combine all Ok results', () => {
      const result = combine([ok(1), ok(2), ok(3)]);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual([1, 2, 3]);
      }
    });

    it('should return first Err', () => {
      const result = combine([ok(1), err('error'), ok(3)]);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBe('error');
      }
    });

    it('should handle empty array', () => {
      const result = combine<number, string>([]);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual([]);
      }
    });
  });
});
