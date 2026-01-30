import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { HOOK_LOCATIONS, HookLocation } from './hook-location.js';

describe('HookLocation', () => {
  describe('create', () => {
    it.each(HOOK_LOCATIONS)('should create valid location: %s', (location) => {
      const result = HookLocation.create(location);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(location);
      }
    });

    it('should reject invalid location', () => {
      const result = HookLocation.create('InvalidLocation');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });
  });

  describe('isSessionLifecycleEvent', () => {
    it('should return true for SessionStart', () => {
      const result = HookLocation.create('SessionStart');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isSessionLifecycleEvent()).toBe(true);
      }
    });

    it('should return true for SessionEnd', () => {
      const result = HookLocation.create('SessionEnd');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isSessionLifecycleEvent()).toBe(true);
      }
    });

    it('should return false for PreToolUse', () => {
      const result = HookLocation.create('PreToolUse');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isSessionLifecycleEvent()).toBe(false);
      }
    });
  });

  describe('toString', () => {
    it('should return the location value', () => {
      const result = HookLocation.create('UserPromptSubmit');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('UserPromptSubmit');
      }
    });
  });
});
