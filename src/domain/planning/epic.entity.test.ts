import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import type { EpicProps } from './epic.entity.js';
import { Epic } from './epic.entity.js';
import { EpicId } from './value-objects/epic-id.js';
import { EpicStatus } from './value-objects/epic-status.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { RemoteRef } from './value-objects/remote-ref.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';

function createTestProps(overrides?: Partial<EpicProps>): EpicProps {
  const titleResult = PlanTitle.create('Test Epic');
  if (!titleResult.ok) throw new Error('Failed to create title');

  return {
    id: EpicId.generate(),
    title: titleResult.value,
    description: 'Epic description',
    status: EpicStatus.draft(),
    order: 1,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('Epic', () => {
  describe('create', () => {
    it('should create a valid epic', () => {
      const props = createTestProps();
      const epic = Epic.create(props);
      expect(epic.title.value).toBe('Test Epic');
      expect(epic.description).toBe('Epic description');
      expect(epic.status.isDraft).toBe(true);
      expect(epic.order).toBe(1);
      expect(epic.parentEpicRef).toBeUndefined();
      expect(epic.remoteRef).toBeUndefined();
    });

    it('should create epic with parent reference', () => {
      const parentId = EpicId.generate();
      const epic = Epic.create(createTestProps({ parentEpicRef: parentId }));
      expect(epic.parentEpicRef?.equals(parentId)).toBe(true);
    });

    it('should expose id via getter', () => {
      const props = createTestProps();
      const epic = Epic.create(props);
      expect(epic.id.equals(props.id)).toBe(true);
    });
  });

  describe('activate', () => {
    it('should transition draft -> active', () => {
      const epic = Epic.create(createTestProps());
      const result = epic.activate();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isActive).toBe(true);
      }
    });

    it('should reject from active status', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.active() }),
      );
      const result = epic.activate();
      expect(isErr(result)).toBe(true);
    });

    it('should reject from completed status', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.completed() }),
      );
      const result = epic.activate();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('complete', () => {
    it('should transition active -> completed', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.active() }),
      );
      const result = epic.complete();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCompleted).toBe(true);
      }
    });

    it('should reject from draft status', () => {
      const epic = Epic.create(createTestProps());
      const result = epic.complete();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('cancel', () => {
    it('should transition draft -> cancelled', () => {
      const epic = Epic.create(createTestProps());
      const result = epic.cancel();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCancelled).toBe(true);
      }
    });

    it('should transition active -> cancelled', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.active() }),
      );
      const result = epic.cancel();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCancelled).toBe(true);
      }
    });

    it('should reject from completed status', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.completed() }),
      );
      const result = epic.cancel();
      expect(isErr(result)).toBe(true);
    });

    it('should reject from cancelled status', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.cancelled() }),
      );
      const result = epic.cancel();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('updateDetails', () => {
    it('should update title when draft', () => {
      const epic = Epic.create(createTestProps());
      const newTitleResult = PlanTitle.create('Updated Title');
      expect(isOk(newTitleResult)).toBe(true);
      if (!isOk(newTitleResult)) return;

      const result = epic.updateDetails({ title: newTitleResult.value });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.title.value).toBe('Updated Title');
      }
    });

    it('should update description and order', () => {
      const epic = Epic.create(createTestProps());
      const result = epic.updateDetails({
        description: 'New desc',
        order: 5,
      });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.description).toBe('New desc');
        expect(result.value.order).toBe(5);
      }
    });

    it('should reject when active', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.active() }),
      );
      const result = epic.updateDetails({ description: 'Nope' });
      expect(isErr(result)).toBe(true);
    });

    it('should reject when completed', () => {
      const epic = Epic.create(
        createTestProps({ status: EpicStatus.completed() }),
      );
      const result = epic.updateDetails({ description: 'Nope' });
      expect(isErr(result)).toBe(true);
    });
  });

  describe('linkRemote', () => {
    it('should set remote reference', () => {
      const epic = Epic.create(createTestProps());
      const remoteRefResult = RemoteRef.create('github', 'repo-1', '10');
      expect(isOk(remoteRefResult)).toBe(true);
      if (!isOk(remoteRefResult)) return;

      const updated = epic.linkRemote(remoteRefResult.value);
      expect(updated.remoteRef?.provider).toBe('github');
      expect(updated.remoteRef?.remoteId).toBe('10');
    });
  });

  describe('updateSyncMetadata', () => {
    it('should update sync metadata', () => {
      const epic = Epic.create(createTestProps());
      const newMeta = SyncMetadata.create({
        lastSyncedAt: new Date(),
        remoteEtag: 'etag-epic',
      });
      const updated = epic.updateSyncMetadata(newMeta);
      expect(updated.syncMetadata.hasBeenSynced).toBe(true);
    });
  });

  describe('immutability', () => {
    it('should return a new instance on mutation', () => {
      const epic = Epic.create(createTestProps());
      const result = epic.activate();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).not.toBe(epic);
        expect(epic.status.isDraft).toBe(true);
        expect(result.value.status.isActive).toBe(true);
      }
    });

    it('should update updatedAt on mutation', () => {
      const past = new Date('2024-01-01');
      const epic = Epic.create(createTestProps({ updatedAt: past }));
      const result = epic.activate();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.updatedAt.getTime()).toBeGreaterThan(
          past.getTime(),
        );
      }
    });

    it('should preserve createdAt on mutation', () => {
      const created = new Date('2024-01-01');
      const epic = Epic.create(createTestProps({ createdAt: created }));
      const result = epic.activate();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.createdAt).toEqual(created);
      }
    });
  });
});
