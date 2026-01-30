import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { ToolList } from './tool-list.js';

describe('ToolList', () => {
  describe('create', () => {
    it('should create valid tool list', () => {
      const result = ToolList.create(['Read', 'Write', 'Bash']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.tools).toEqual(['Read', 'Write', 'Bash']);
      }
    });

    it('should allow wildcard', () => {
      const result = ToolList.create(['*']);
      expect(isOk(result)).toBe(true);
    });

    it('should allow tools with patterns', () => {
      const result = ToolList.create(['Bash(git*)', 'Read']);
      expect(isOk(result)).toBe(true);
    });

    it('should trim tool names', () => {
      const result = ToolList.create(['  Read  ', '  Write  ']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.tools).toEqual(['Read', 'Write']);
      }
    });

    it('should reject duplicate tools', () => {
      const result = ToolList.create(['Read', 'Read']);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('DUPLICATE_ENTRY');
      }
    });

    it('should reject invalid tool format', () => {
      const result = ToolList.create(['@invalid']);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_FORMAT');
      }
    });
  });

  describe('factory methods', () => {
    it('should create empty list', () => {
      const list = ToolList.empty();
      expect(list.isEmpty).toBe(true);
      expect(list.count).toBe(0);
    });

    it('should create wildcard list', () => {
      const list = ToolList.wildcard();
      expect(list.tools).toEqual(['*']);
    });
  });

  describe('contains', () => {
    it('should return true for contained tool', () => {
      const result = ToolList.create(['Read', 'Write']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.contains('Read')).toBe(true);
      }
    });

    it('should return false for non-contained tool', () => {
      const result = ToolList.create(['Read', 'Write']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.contains('Bash')).toBe(false);
      }
    });

    it('should return true for any tool with wildcard', () => {
      const list = ToolList.wildcard();
      expect(list.contains('AnyTool')).toBe(true);
    });
  });

  describe('matches', () => {
    it('should match exact tool name', () => {
      const result = ToolList.create(['Read']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.matches('Read')).toBe(true);
        expect(result.value.matches('Write')).toBe(false);
      }
    });

    it('should match wildcard pattern', () => {
      const result = ToolList.create(['Bash*']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.matches('Bash')).toBe(true);
        expect(result.value.matches('BashCommand')).toBe(true);
        expect(result.value.matches('Read')).toBe(false);
      }
    });

    it('should match global wildcard', () => {
      const list = ToolList.wildcard();
      expect(list.matches('AnyTool')).toBe(true);
    });
  });

  describe('toString', () => {
    it('should return comma-separated list', () => {
      const result = ToolList.create(['Read', 'Write', 'Bash']);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('Read, Write, Bash');
      }
    });

    it('should return empty string for empty list', () => {
      const list = ToolList.empty();
      expect(list.toString()).toBe('');
    });
  });
});
