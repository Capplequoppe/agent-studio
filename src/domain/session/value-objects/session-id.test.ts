import { describe, expect, it } from 'vitest';
import { SessionId } from './session-id.js';

describe('SessionId', () => {
  describe('generate', () => {
    it('should generate a valid UUID', () => {
      const id = SessionId.generate();
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    });

    it('should generate unique IDs', () => {
      const id1 = SessionId.generate();
      const id2 = SessionId.generate();
      expect(id1.value).not.toBe(id2.value);
    });
  });

  describe('fromString', () => {
    it('should create from valid UUID string', () => {
      const uuid = crypto.randomUUID();
      const id = SessionId.fromString(uuid);
      expect(id.value).toBe(uuid);
    });
  });

  describe('equals', () => {
    it('should return true for same value', () => {
      const uuid = crypto.randomUUID();
      const id1 = SessionId.fromString(uuid);
      const id2 = SessionId.fromString(uuid);
      expect(id1.equals(id2)).toBe(true);
    });

    it('should return false for different values', () => {
      const id1 = SessionId.generate();
      const id2 = SessionId.generate();
      expect(id1.equals(id2)).toBe(false);
    });
  });
});
