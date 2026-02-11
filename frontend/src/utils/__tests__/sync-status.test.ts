/**
 * Sync Status Utilities Tests
 */

import { describe, expect, it } from 'vitest';
import type { SyncResult } from '../../api/endpoints/sync';
import type { Plan } from '../../api/types/models';
import { PlanStatus } from '../../api/types/models';
import {
  type SyncStatus,
  computeSyncStatus,
  formatSyncResult,
  getProviderName,
  getProviderUrl,
} from '../sync-status';

/**
 * Helper to create minimal plan for testing
 */
function createMockPlan(remoteRef?: string | null): Plan {
  const plan: Plan = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    title: 'Test Plan',
    status: PlanStatus.Active,
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 1,
  };

  // Conditionally add remoteRef to avoid exactOptionalPropertyTypes issue
  if (remoteRef !== undefined) {
    return { ...plan, remoteRef };
  }

  return plan;
}

describe('computeSyncStatus', () => {
  it('returns not_configured when plan has no remoteRef', () => {
    const plan = createMockPlan();
    const status = computeSyncStatus(plan);
    expect(status).toBe('not_configured');
  });

  it('returns not_configured when plan is undefined', () => {
    const status = computeSyncStatus(undefined);
    expect(status).toBe('not_configured');
  });

  it('returns synced when plan has remoteRef (MVP behavior)', () => {
    const plan = createMockPlan('gitlab:12345');
    const status = computeSyncStatus(plan);
    expect(status).toBe('synced');
  });

  it('returns synced for GitHub remote ref', () => {
    const plan = createMockPlan('github:owner/repo');
    const status = computeSyncStatus(plan);
    expect(status).toBe('synced');
  });

  it('type guards all SyncStatus values', () => {
    const statuses: SyncStatus[] = [
      'synced',
      'out_of_sync',
      'conflicts',
      'not_configured',
    ];

    // All statuses should be valid
    for (const status of statuses) {
      expect(status).toBeTruthy();
    }
  });
});

describe('formatSyncResult', () => {
  it('formats publish-only result', () => {
    const result: SyncResult = {
      published: 5,
      pulled: 0,
      conflicts: 0,
    };
    expect(formatSyncResult(result)).toBe('5 published');
  });

  it('formats pull-only result', () => {
    const result: SyncResult = {
      published: 0,
      pulled: 3,
      conflicts: 0,
    };
    expect(formatSyncResult(result)).toBe('3 pulled');
  });

  it('formats sync result with both publish and pull', () => {
    const result: SyncResult = {
      published: 2,
      pulled: 3,
      conflicts: 0,
    };
    expect(formatSyncResult(result)).toBe('2 published, 3 pulled');
  });

  it('formats result with conflicts (singular)', () => {
    const result: SyncResult = {
      published: 0,
      pulled: 0,
      conflicts: 1,
    };
    expect(formatSyncResult(result)).toBe('1 conflict');
  });

  it('formats result with conflicts (plural)', () => {
    const result: SyncResult = {
      published: 0,
      pulled: 0,
      conflicts: 3,
    };
    expect(formatSyncResult(result)).toBe('3 conflicts');
  });

  it('formats complete sync with all values', () => {
    const result: SyncResult = {
      published: 2,
      pulled: 3,
      conflicts: 1,
    };
    expect(formatSyncResult(result)).toBe('2 published, 3 pulled, 1 conflict');
  });

  it('returns "No changes" when all values are zero', () => {
    const result: SyncResult = {
      published: 0,
      pulled: 0,
      conflicts: 0,
    };
    expect(formatSyncResult(result)).toBe('No changes');
  });
});

describe('getProviderUrl', () => {
  it('returns GitLab URL for GitLab provider', () => {
    const url = getProviderUrl('gitlab:12345');
    expect(url).toBe('https://gitlab.com/project/12345');
  });

  it('returns GitHub URL for GitHub provider', () => {
    const url = getProviderUrl('github:owner/repo');
    expect(url).toBe('https://github.com/owner/repo');
  });

  it('returns null for invalid remoteRef format', () => {
    const url = getProviderUrl('invalid:format');
    expect(url).toBeNull();
  });

  it('returns null for null remoteRef', () => {
    const url = getProviderUrl(null);
    expect(url).toBeNull();
  });

  it('returns null for undefined remoteRef', () => {
    const url = getProviderUrl(undefined);
    expect(url).toBeNull();
  });

  it('returns null for empty remoteRef', () => {
    const url = getProviderUrl('');
    expect(url).toBeNull();
  });

  it('returns null for malformed provider', () => {
    const url = getProviderUrl('bitbucket:12345');
    expect(url).toBeNull();
  });
});

describe('getProviderName', () => {
  it('returns "GitLab" for GitLab provider', () => {
    const name = getProviderName('gitlab:12345');
    expect(name).toBe('GitLab');
  });

  it('returns "GitHub" for GitHub provider', () => {
    const name = getProviderName('github:owner/repo');
    expect(name).toBe('GitHub');
  });

  it('returns "Remote" for invalid remoteRef', () => {
    const name = getProviderName('invalid:format');
    expect(name).toBe('Remote');
  });

  it('returns "Remote" for null remoteRef', () => {
    const name = getProviderName(null);
    expect(name).toBe('Remote');
  });

  it('returns "Remote" for undefined remoteRef', () => {
    const name = getProviderName(undefined);
    expect(name).toBe('Remote');
  });

  it('returns "Remote" for empty remoteRef', () => {
    const name = getProviderName('');
    expect(name).toBe('Remote');
  });
});
