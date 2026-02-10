import { describe, expect, it } from 'vitest';
import {
  formatRemoteRef,
  parseRemoteRef,
  validateProjectId,
} from '../sync-validation';

describe('validateProjectId', () => {
  describe('GitLab validation', () => {
    it('should accept valid numeric project ID', () => {
      expect(validateProjectId('gitlab', '12345')).toBeNull();
      expect(validateProjectId('gitlab', '1')).toBeNull();
      expect(validateProjectId('gitlab', '999999999')).toBeNull();
    });

    it('should reject non-numeric project ID', () => {
      expect(validateProjectId('gitlab', 'abc')).toBe(
        'GitLab project ID must be numeric',
      );
      expect(validateProjectId('gitlab', 'project-123')).toBe(
        'GitLab project ID must be numeric',
      );
      expect(validateProjectId('gitlab', '12.34')).toBe(
        'GitLab project ID must be numeric',
      );
    });

    it('should reject empty project ID', () => {
      expect(validateProjectId('gitlab', '')).toBe('Project ID is required');
      expect(validateProjectId('gitlab', '   ')).toBe('Project ID is required');
    });
  });

  describe('GitHub validation', () => {
    it('should accept valid owner/repo format', () => {
      expect(validateProjectId('github', 'facebook/react')).toBeNull();
      expect(validateProjectId('github', 'microsoft/typescript')).toBeNull();
      expect(validateProjectId('github', 'a/b')).toBeNull();
    });

    it('should reject invalid formats', () => {
      expect(validateProjectId('github', 'myrepo')).toBe(
        'GitHub repository must be in format: owner/repo',
      );
      expect(validateProjectId('github', 'owner/')).toBe(
        'GitHub repository must be in format: owner/repo',
      );
      expect(validateProjectId('github', '/repo')).toBe(
        'GitHub repository must be in format: owner/repo',
      );
      expect(validateProjectId('github', 'owner/repo/extra')).toBe(
        'GitHub repository must be in format: owner/repo',
      );
    });

    it('should reject empty project ID', () => {
      expect(validateProjectId('github', '')).toBe('Project ID is required');
      expect(validateProjectId('github', '   ')).toBe('Project ID is required');
    });
  });
});

describe('parseRemoteRef', () => {
  it('should parse valid GitLab remote ref', () => {
    const result = parseRemoteRef('gitlab:12345');
    expect(result).toEqual({
      provider: 'gitlab',
      projectId: '12345',
    });
  });

  it('should parse valid GitHub remote ref', () => {
    const result = parseRemoteRef('github:facebook/react');
    expect(result).toEqual({
      provider: 'github',
      projectId: 'facebook/react',
    });
  });

  it('should return null for invalid provider', () => {
    expect(parseRemoteRef('bitbucket:12345')).toBeNull();
    expect(parseRemoteRef('invalid:project')).toBeNull();
  });

  it('should return null for malformed ref', () => {
    expect(parseRemoteRef('gitlab')).toBeNull();
    expect(parseRemoteRef('gitlab:')).toBeNull();
    expect(parseRemoteRef(':12345')).toBeNull();
  });

  it('should return null for null or undefined input', () => {
    expect(parseRemoteRef(null)).toBeNull();
    expect(parseRemoteRef(undefined)).toBeNull();
  });
});

describe('formatRemoteRef', () => {
  it('should format GitLab remote ref', () => {
    expect(formatRemoteRef('gitlab', '12345')).toBe('gitlab:12345');
  });

  it('should format GitHub remote ref', () => {
    expect(formatRemoteRef('github', 'facebook/react')).toBe(
      'github:facebook/react',
    );
  });
});

describe('round-trip conversion', () => {
  it('should preserve GitLab ref through parse and format', () => {
    const original = 'gitlab:12345';
    const parsed = parseRemoteRef(original);
    expect(parsed).not.toBeNull();
    if (parsed) {
      const formatted = formatRemoteRef(parsed.provider, parsed.projectId);
      expect(formatted).toBe(original);
    }
  });

  it('should preserve GitHub ref through parse and format', () => {
    const original = 'github:facebook/react';
    const parsed = parseRemoteRef(original);
    expect(parsed).not.toBeNull();
    if (parsed) {
      const formatted = formatRemoteRef(parsed.provider, parsed.projectId);
      expect(formatted).toBe(original);
    }
  });
});
