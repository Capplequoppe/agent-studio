import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../../shared/result.js';
import { RemoteRef } from './remote-ref.js';

describe('RemoteRef', () => {
  describe('create', () => {
    it('should create a gitlab remote ref', () => {
      const result = RemoteRef.create('gitlab', 'my-project', '42');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.provider).toBe('gitlab');
        expect(result.value.projectId).toBe('my-project');
        expect(result.value.remoteId).toBe('42');
        expect(result.value.url).toBeUndefined();
      }
    });

    it('should create a github remote ref with url', () => {
      const result = RemoteRef.create(
        'github',
        'owner/repo',
        '123',
        'https://github.com/owner/repo/issues/123',
      );
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.provider).toBe('github');
        expect(result.value.url).toBe(
          'https://github.com/owner/repo/issues/123',
        );
      }
    });

    it('should reject invalid provider', () => {
      const result = RemoteRef.create('jira', 'project', '1');
      expect(isErr(result)).toBe(true);
    });

    it('should reject empty projectId', () => {
      const result = RemoteRef.create('gitlab', '', '42');
      expect(isErr(result)).toBe(true);
    });

    it('should reject empty remoteId', () => {
      const result = RemoteRef.create('gitlab', 'project', '');
      expect(isErr(result)).toBe(true);
    });

    it('should trim projectId and remoteId', () => {
      const result = RemoteRef.create('gitlab', ' project ', ' 42 ');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.projectId).toBe('project');
        expect(result.value.remoteId).toBe('42');
      }
    });
  });

  describe('toString', () => {
    it('should format as provider:project#id', () => {
      const result = RemoteRef.create('gitlab', 'my-project', '42');
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.toString()).toBe('gitlab:my-project#42');
      }
    });
  });

  describe('equals', () => {
    it('should return true for same ref', () => {
      const r1 = RemoteRef.create('gitlab', 'proj', '1');
      const r2 = RemoteRef.create('gitlab', 'proj', '1');
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(true);
      }
    });

    it('should return false for different ref', () => {
      const r1 = RemoteRef.create('gitlab', 'proj', '1');
      const r2 = RemoteRef.create('gitlab', 'proj', '2');
      expect(isOk(r1) && isOk(r2)).toBe(true);
      if (isOk(r1) && isOk(r2)) {
        expect(r1.value.equals(r2.value)).toBe(false);
      }
    });
  });
});
