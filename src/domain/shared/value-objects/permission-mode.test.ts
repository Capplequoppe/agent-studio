import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { PermissionMode } from './permission-mode.js';

describe('PermissionMode', () => {
  describe('create', () => {
    it('should create default mode', () => {
      const result = PermissionMode.create('default');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('default');
      }
    });

    it('should create acceptEdits mode', () => {
      const result = PermissionMode.create('acceptEdits');
      expect(isOk(result)).toBe(true);
    });

    it('should create dontAsk mode', () => {
      const result = PermissionMode.create('dontAsk');
      expect(isOk(result)).toBe(true);
    });

    it('should create bypassPermissions mode', () => {
      const result = PermissionMode.create('bypassPermissions');
      expect(isOk(result)).toBe(true);
    });

    it('should create plan mode', () => {
      const result = PermissionMode.create('plan');
      expect(isOk(result)).toBe(true);
    });

    it('should reject invalid mode', () => {
      const result = PermissionMode.create('invalid');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_ENUM_VALUE');
      }
    });
  });

  describe('factory methods', () => {
    it('should create default mode', () => {
      const mode = PermissionMode.default();
      expect(mode.value).toBe('default');
      expect(mode.isDefault()).toBe(true);
    });

    it('should create acceptEdits mode', () => {
      const mode = PermissionMode.acceptEdits();
      expect(mode.value).toBe('acceptEdits');
    });

    it('should create dontAsk mode', () => {
      const mode = PermissionMode.dontAsk();
      expect(mode.value).toBe('dontAsk');
    });

    it('should create bypassPermissions mode', () => {
      const mode = PermissionMode.bypassPermissions();
      expect(mode.value).toBe('bypassPermissions');
      expect(mode.isBypassPermissions()).toBe(true);
    });

    it('should create plan mode', () => {
      const mode = PermissionMode.plan();
      expect(mode.value).toBe('plan');
    });
  });

  describe('predicates', () => {
    it('isDefault should return true only for default mode', () => {
      expect(PermissionMode.default().isDefault()).toBe(true);
      expect(PermissionMode.acceptEdits().isDefault()).toBe(false);
    });

    it('isBypassPermissions should return true only for bypassPermissions mode', () => {
      expect(PermissionMode.bypassPermissions().isBypassPermissions()).toBe(
        true,
      );
      expect(PermissionMode.default().isBypassPermissions()).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return the mode value', () => {
      expect(PermissionMode.default().toString()).toBe('default');
      expect(PermissionMode.bypassPermissions().toString()).toBe(
        'bypassPermissions',
      );
    });
  });
});
