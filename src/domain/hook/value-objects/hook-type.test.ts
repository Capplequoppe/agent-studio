import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { HookType } from './hook-type.js';

describe('HookType', () => {
  describe('create', () => {
    it('should create prompt type', () => {
      const result = HookType.create('prompt');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('prompt');
      }
    });

    it('should create command type', () => {
      const result = HookType.create('command');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('command');
      }
    });

    it('should reject invalid type', () => {
      const result = HookType.create('invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });
  });

  describe('factory methods', () => {
    it('should create prompt type', () => {
      const type = HookType.prompt();
      expect(type.value).toBe('prompt');
      expect(type.isPrompt()).toBe(true);
      expect(type.isCommand()).toBe(false);
    });

    it('should create command type', () => {
      const type = HookType.command();
      expect(type.value).toBe('command');
      expect(type.isCommand()).toBe(true);
      expect(type.isPrompt()).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return the type value', () => {
      expect(HookType.prompt().toString()).toBe('prompt');
      expect(HookType.command().toString()).toBe('command');
    });
  });
});
