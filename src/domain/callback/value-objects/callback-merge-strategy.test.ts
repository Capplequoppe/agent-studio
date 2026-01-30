import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { CallbackMergeStrategy } from './callback-merge-strategy.js';

describe('CallbackMergeStrategy', () => {
  describe('append', () => {
    it('should create an append strategy', () => {
      const strategy = CallbackMergeStrategy.append();

      expect(strategy.value).toBe('append');
      expect(strategy.isAppend).toBe(true);
      expect(strategy.isReplace).toBe(false);
    });
  });

  describe('replace', () => {
    it('should create a replace strategy', () => {
      const strategy = CallbackMergeStrategy.replace();

      expect(strategy.value).toBe('replace');
      expect(strategy.isAppend).toBe(false);
      expect(strategy.isReplace).toBe(true);
    });
  });

  describe('default', () => {
    it('should return append as default', () => {
      const strategy = CallbackMergeStrategy.default();

      expect(strategy.isAppend).toBe(true);
    });
  });

  describe('create', () => {
    it('should create append strategy from string', () => {
      const result = CallbackMergeStrategy.create('append');

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isAppend).toBe(true);
      }
    });

    it('should create replace strategy from string', () => {
      const result = CallbackMergeStrategy.create('replace');

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isReplace).toBe(true);
      }
    });

    it('should fail for invalid strategy', () => {
      const result = CallbackMergeStrategy.create('invalid');

      expect(isOk(result)).toBe(false);
    });
  });

  describe('equals', () => {
    it('should return true for same strategy', () => {
      const strategy1 = CallbackMergeStrategy.append();
      const strategy2 = CallbackMergeStrategy.append();

      expect(strategy1.equals(strategy2)).toBe(true);
    });

    it('should return false for different strategies', () => {
      const strategy1 = CallbackMergeStrategy.append();
      const strategy2 = CallbackMergeStrategy.replace();

      expect(strategy1.equals(strategy2)).toBe(false);
    });
  });
});
