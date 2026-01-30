import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../result.js';
import { PromptContent } from './prompt-content.js';

describe('PromptContent', () => {
  describe('create', () => {
    it('should create valid prompt content', () => {
      const result = PromptContent.create('You are a helpful assistant.');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe('You are a helpful assistant.');
      }
    });

    it('should preserve whitespace', () => {
      const content = '  content with spaces  ';
      const result = PromptContent.create(content);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(content);
      }
    });

    it('should allow very long content', () => {
      const result = PromptContent.create('a'.repeat(100000));
      expect(isOk(result)).toBe(true);
    });

    it('should reject empty string', () => {
      const result = PromptContent.create('');
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });

    it('should reject content exceeding max length', () => {
      const result = PromptContent.create('a'.repeat(100001));
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe('INVALID_LENGTH');
      }
    });
  });

  describe('toString', () => {
    it('should return the content value', () => {
      const result = PromptContent.create('Test content');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('Test content');
      }
    });
  });
});
