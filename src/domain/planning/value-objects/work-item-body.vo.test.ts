import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { WorkItemBody } from './work-item-body.vo.js';

describe('WorkItemBody', () => {
  describe('create', () => {
    it('should create a WorkItemBody with valid content', () => {
      const content = 'This is a work item body with detailed information.';
      const result = WorkItemBody.create(content);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const body = result.value;
        expect(body.content).toBe(content);
      }
    });

    it('should create a WorkItemBody with empty string', () => {
      const result = WorkItemBody.create('');

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const body = result.value;
        expect(body.content).toBe('');
      }
    });

    it('should create a WorkItemBody with multiline content', () => {
      const content = `Line 1
Line 2
Line 3`;
      const result = WorkItemBody.create(content);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const body = result.value;
        expect(body.content).toBe(content);
      }
    });

    it('should create a WorkItemBody with special characters', () => {
      const content = 'Body with special chars: @#$%^&*()[]{}|\\/<>?';
      const result = WorkItemBody.create(content);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const body = result.value;
        expect(body.content).toBe(content);
      }
    });
  });

  describe('empty', () => {
    it('should create an empty WorkItemBody', () => {
      const body = WorkItemBody.empty();

      expect(body.content).toBe('');
    });
  });

  describe('content', () => {
    it('should retrieve the content', () => {
      const content = 'Test content';
      const result = WorkItemBody.create(content);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const body = result.value;
        expect(body.content).toBe(content);
      }
    });
  });

  describe('equality', () => {
    it('should consider two WorkItemBodies with same content as equal', () => {
      const content = 'Same content';
      const body1Result = WorkItemBody.create(content);
      const body2Result = WorkItemBody.create(content);

      expect(isOk(body1Result)).toBe(true);
      expect(isOk(body2Result)).toBe(true);

      if (isOk(body1Result) && isOk(body2Result)) {
        const body1 = body1Result.value;
        const body2 = body2Result.value;
        expect(body1.equals(body2)).toBe(true);
      }
    });

    it('should consider two WorkItemBodies with different content as not equal', () => {
      const body1Result = WorkItemBody.create('Content 1');
      const body2Result = WorkItemBody.create('Content 2');

      expect(isOk(body1Result)).toBe(true);
      expect(isOk(body2Result)).toBe(true);

      if (isOk(body1Result) && isOk(body2Result)) {
        const body1 = body1Result.value;
        const body2 = body2Result.value;
        expect(body1.equals(body2)).toBe(false);
      }
    });

    it('should consider two empty WorkItemBodies as equal', () => {
      const body1 = WorkItemBody.empty();
      const body2 = WorkItemBody.empty();

      expect(body1.equals(body2)).toBe(true);
    });

    it('should return false when comparing with null', () => {
      const body = WorkItemBody.empty();

      expect(body.equals(null)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      const body = WorkItemBody.empty();

      expect(body.equals(undefined)).toBe(false);
    });
  });
});
