import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { Dependency } from './dependency.js';
import { WorkItemId } from './work-item-id.js';

describe('Dependency', () => {
  describe('create', () => {
    it('should create a valid dependency', () => {
      const from = WorkItemId.generate();
      const to = WorkItemId.generate();
      const result = Dependency.create(from, to);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.fromId).toBe(from.value);
        expect(result.value.toId).toBe(to.value);
      }
    });

    it('should reject self-dependency', () => {
      const id = WorkItemId.generate();
      const result = Dependency.create(id, id);
      expect(isErr(result)).toBe(true);
    });
  });

  describe('reconstitute', () => {
    it('should reconstitute from raw values', () => {
      const dep = Dependency.reconstitute('id-1', 'id-2');
      expect(dep.fromId).toBe('id-1');
      expect(dep.toId).toBe('id-2');
    });
  });

  describe('equals', () => {
    it('should return true for same dependency', () => {
      const d1 = Dependency.reconstitute('a', 'b');
      const d2 = Dependency.reconstitute('a', 'b');
      expect(d1.equals(d2)).toBe(true);
    });

    it('should return false for different dependency', () => {
      const d1 = Dependency.reconstitute('a', 'b');
      const d2 = Dependency.reconstitute('a', 'c');
      expect(d1.equals(d2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should format as from -> to', () => {
      const dep = Dependency.reconstitute('id-1', 'id-2');
      expect(dep.toString()).toBe('id-1 -> id-2');
    });
  });
});
