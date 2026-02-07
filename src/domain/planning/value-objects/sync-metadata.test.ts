import { describe, expect, it } from 'vitest';
import { SyncMetadata } from './sync-metadata.js';

describe('SyncMetadata', () => {
  describe('empty', () => {
    it('should create empty metadata', () => {
      const meta = SyncMetadata.empty();
      expect(meta.lastSyncedAt).toBeUndefined();
      expect(meta.lastModifiedLocally).toBeUndefined();
      expect(meta.lastModifiedRemotely).toBeUndefined();
      expect(meta.remoteEtag).toBeUndefined();
      expect(meta.hasBeenSynced).toBe(false);
    });
  });

  describe('create', () => {
    it('should create with all fields', () => {
      const now = new Date();
      const meta = SyncMetadata.create({
        lastSyncedAt: now,
        lastModifiedLocally: now,
        lastModifiedRemotely: now,
        remoteEtag: 'etag-123',
      });
      expect(meta.lastSyncedAt).toEqual(now);
      expect(meta.remoteEtag).toBe('etag-123');
    });
  });

  describe('hasLocalChanges', () => {
    it('should return false when no local modifications', () => {
      const meta = SyncMetadata.empty();
      expect(meta.hasLocalChanges).toBe(false);
    });

    it('should return true when locally modified after sync', () => {
      const syncTime = new Date('2024-01-01');
      const localTime = new Date('2024-01-02');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedLocally: localTime,
      });
      expect(meta.hasLocalChanges).toBe(true);
    });

    it('should return false when locally modified before sync', () => {
      const localTime = new Date('2024-01-01');
      const syncTime = new Date('2024-01-02');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedLocally: localTime,
      });
      expect(meta.hasLocalChanges).toBe(false);
    });

    it('should return true when locally modified but never synced', () => {
      const meta = SyncMetadata.create({
        lastModifiedLocally: new Date(),
      });
      expect(meta.hasLocalChanges).toBe(true);
    });
  });

  describe('hasRemoteChanges', () => {
    it('should return true when remotely modified after sync', () => {
      const syncTime = new Date('2024-01-01');
      const remoteTime = new Date('2024-01-02');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedRemotely: remoteTime,
      });
      expect(meta.hasRemoteChanges).toBe(true);
    });

    it('should return false when remotely modified before sync', () => {
      const remoteTime = new Date('2024-01-01');
      const syncTime = new Date('2024-01-02');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedRemotely: remoteTime,
      });
      expect(meta.hasRemoteChanges).toBe(false);
    });
  });

  describe('hasConflict', () => {
    it('should detect conflict when both sides modified after sync', () => {
      const syncTime = new Date('2024-01-01');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedLocally: new Date('2024-01-02'),
        lastModifiedRemotely: new Date('2024-01-03'),
      });
      expect(meta.hasConflict).toBe(true);
    });

    it('should not detect conflict when only one side modified', () => {
      const syncTime = new Date('2024-01-01');
      const meta = SyncMetadata.create({
        lastSyncedAt: syncTime,
        lastModifiedLocally: new Date('2024-01-02'),
      });
      expect(meta.hasConflict).toBe(false);
    });
  });

  describe('mutation methods', () => {
    it('should mark locally modified', () => {
      const meta = SyncMetadata.empty();
      const updated = meta.markLocallyModified();
      expect(updated.lastModifiedLocally).toBeDefined();
      expect(updated.hasLocalChanges).toBe(true);
    });

    it('should mark remotely modified', () => {
      const meta = SyncMetadata.empty();
      const updated = meta.markRemotelyModified('etag-456');
      expect(updated.lastModifiedRemotely).toBeDefined();
      expect(updated.remoteEtag).toBe('etag-456');
    });

    it('should mark synced', () => {
      const meta = SyncMetadata.create({
        lastModifiedLocally: new Date(),
      });
      const synced = meta.markSynced('etag-789');
      expect(synced.lastSyncedAt).toBeDefined();
      expect(synced.remoteEtag).toBe('etag-789');
      expect(synced.hasBeenSynced).toBe(true);
    });
  });
});
