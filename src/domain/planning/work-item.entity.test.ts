import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { EpicId } from './value-objects/epic-id.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { RemoteRef } from './value-objects/remote-ref.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';
import { TaskRef } from './value-objects/task-ref.js';
import { WorkItemId } from './value-objects/work-item-id.js';
import { WorkItemPriority } from './value-objects/work-item-priority.js';
import { WorkItemStatus } from './value-objects/work-item-status.js';
import type { WorkItemProps } from './work-item.entity.js';
import { WorkItem } from './work-item.entity.js';

function createTestProps(overrides?: Partial<WorkItemProps>): WorkItemProps {
  const titleResult = PlanTitle.create('Test Work Item');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const props: WorkItemProps = {
    id: WorkItemId.generate(),
    title: titleResult.value,
    description: 'Test description',
    status: WorkItemStatus.draft(),
    priority: WorkItemPriority.medium(),
    epicRef: EpicId.generate(),
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: ['criterion 1', 'criterion 2'],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };

  // Conditionally add execution plan fields if provided in overrides
  if (overrides?.files !== undefined) props.files = overrides.files;
  if (overrides?.testCases !== undefined) props.testCases = overrides.testCases;
  if (overrides?.additionalNotes !== undefined)
    props.additionalNotes = overrides.additionalNotes;
  if (overrides?.architectureNotes !== undefined)
    props.architectureNotes = overrides.architectureNotes;

  return props;
}

describe('WorkItem', () => {
  describe('create', () => {
    it('should create a valid work item', () => {
      const props = createTestProps();
      const item = WorkItem.create(props);
      expect(item.title.value).toBe('Test Work Item');
      expect(item.description).toBe('Test description');
      expect(item.status.isDraft).toBe(true);
      expect(item.priority.isMedium).toBe(true);
      expect(item.epicRef).toBe(props.epicRef);
      expect(item.taskRef).toBeUndefined();
      expect(item.remoteRef).toBeUndefined();
      expect(item.acceptanceCriteria).toEqual(['criterion 1', 'criterion 2']);
    });

    it('should expose id via getter', () => {
      const props = createTestProps();
      const item = WorkItem.create(props);
      expect(item.id.equals(props.id)).toBe(true);
    });
  });

  describe('markReady', () => {
    it('should transition draft -> ready', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.markReady();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isReady).toBe(true);
      }
    });

    it('should reject from non-draft status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const result = item.markReady();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('start', () => {
    it('should transition ready -> in_progress with taskRef', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const taskRefResult = TaskRef.create('my-task-ref-123');
      expect(isOk(taskRefResult)).toBe(true);
      if (!isOk(taskRefResult)) return;

      const result = item.start(taskRefResult.value);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isInProgress).toBe(true);
        expect(result.value.taskRef?.value).toBe('my-task-ref-123');
      }
    });

    it('should reject from draft status', () => {
      const item = WorkItem.create(createTestProps());
      const taskRefResult = TaskRef.create('some-ref');
      if (!isOk(taskRefResult)) return;

      const result = item.start(taskRefResult.value);
      expect(isErr(result)).toBe(true);
    });

    it('should reject from completed status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.completed() }),
      );
      const taskRefResult = TaskRef.create('some-ref');
      if (!isOk(taskRefResult)) return;

      const result = item.start(taskRefResult.value);
      expect(isErr(result)).toBe(true);
    });
  });

  describe('complete', () => {
    it('should transition in_progress -> completed', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.inProgress() }),
      );
      const result = item.complete();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCompleted).toBe(true);
      }
    });

    it('should reject from draft status', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.complete();
      expect(isErr(result)).toBe(true);
    });

    it('should reject from ready status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const result = item.complete();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('fail', () => {
    it('should transition in_progress -> failed', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.inProgress() }),
      );
      const result = item.fail();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isFailed).toBe(true);
      }
    });

    it('should reject from ready status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const result = item.fail();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('block', () => {
    it('should transition draft -> blocked', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.block();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isBlocked).toBe(true);
      }
    });

    it('should transition ready -> blocked', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const result = item.block();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isBlocked).toBe(true);
      }
    });

    it('should reject from in_progress status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.inProgress() }),
      );
      const result = item.block();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('unblock', () => {
    it('should transition blocked -> ready', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.blocked() }),
      );
      const result = item.unblock();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isReady).toBe(true);
      }
    });

    it('should reject from draft status', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.unblock();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('cancel', () => {
    it('should transition from draft -> cancelled', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.cancel();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCancelled).toBe(true);
      }
    });

    it('should transition from in_progress -> cancelled', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.inProgress() }),
      );
      const result = item.cancel();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.status.isCancelled).toBe(true);
      }
    });

    it('should reject from completed status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.completed() }),
      );
      const result = item.cancel();
      expect(isErr(result)).toBe(true);
    });

    it('should reject from cancelled status', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.cancelled() }),
      );
      const result = item.cancel();
      expect(isErr(result)).toBe(true);
    });
  });

  describe('updateDetails', () => {
    it('should update title when draft', () => {
      const item = WorkItem.create(createTestProps());
      const newTitleResult = PlanTitle.create('Updated Title');
      expect(isOk(newTitleResult)).toBe(true);
      if (!isOk(newTitleResult)) return;

      const result = item.updateDetails({ title: newTitleResult.value });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.title.value).toBe('Updated Title');
        expect(result.value.description).toBe('Test description');
      }
    });

    it('should update description and priority when ready', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.ready() }),
      );
      const result = item.updateDetails({
        description: 'New description',
        priority: WorkItemPriority.high(),
      });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.description).toBe('New description');
        expect(result.value.priority.isHigh).toBe(true);
      }
    });

    it('should update acceptance criteria', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.updateDetails({
        acceptanceCriteria: ['new criterion'],
      });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.acceptanceCriteria).toEqual(['new criterion']);
      }
    });

    it('should reject when in_progress', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.inProgress() }),
      );
      const result = item.updateDetails({ description: 'Nope' });
      expect(isErr(result)).toBe(true);
    });

    it('should reject when completed', () => {
      const item = WorkItem.create(
        createTestProps({ status: WorkItemStatus.completed() }),
      );
      const result = item.updateDetails({ description: 'Nope' });
      expect(isErr(result)).toBe(true);
    });
  });

  describe('linkRemote', () => {
    it('should set remote reference', () => {
      const item = WorkItem.create(createTestProps());
      const remoteRefResult = RemoteRef.create('gitlab', 'proj-1', '42');
      expect(isOk(remoteRefResult)).toBe(true);
      if (!isOk(remoteRefResult)) return;

      const updated = item.linkRemote(remoteRefResult.value);
      expect(updated.remoteRef?.provider).toBe('gitlab');
      expect(updated.remoteRef?.remoteId).toBe('42');
    });
  });

  describe('updateSyncMetadata', () => {
    it('should update sync metadata', () => {
      const item = WorkItem.create(createTestProps());
      const newMeta = SyncMetadata.create({
        lastSyncedAt: new Date(),
        remoteEtag: 'etag-1',
      });
      const updated = item.updateSyncMetadata(newMeta);
      expect(updated.syncMetadata.hasBeenSynced).toBe(true);
      expect(updated.syncMetadata.remoteEtag).toBe('etag-1');
    });
  });

  describe('execution plan fields', () => {
    it('should create work item with files', () => {
      const files = ['src/domain/entity.ts', 'src/domain/entity.test.ts'];
      const item = WorkItem.create(createTestProps({ files }));
      expect(item.files).toEqual(files);
    });

    it('should create work item with testCases', () => {
      const testCases =
        'describe("Entity", () => { it("should work", () => {}) })';
      const item = WorkItem.create(createTestProps({ testCases }));
      expect(item.testCases).toBe(testCases);
    });

    it('should create work item with additionalNotes', () => {
      const additionalNotes = 'Be careful with database migrations';
      const item = WorkItem.create(createTestProps({ additionalNotes }));
      expect(item.additionalNotes).toBe(additionalNotes);
    });

    it('should create work item with architectureNotes', () => {
      const architectureNotes = 'Follow DDD patterns, use value objects';
      const item = WorkItem.create(createTestProps({ architectureNotes }));
      expect(item.architectureNotes).toBe(architectureNotes);
    });

    it('should create work item with all execution plan fields', () => {
      const files = ['src/file1.ts', 'src/file2.ts'];
      const testCases = 'test code';
      const additionalNotes = 'additional context';
      const architectureNotes = 'SOLID principles';
      const item = WorkItem.create(
        createTestProps({
          files,
          testCases,
          additionalNotes,
          architectureNotes,
        }),
      );
      expect(item.files).toEqual(files);
      expect(item.testCases).toBe(testCases);
      expect(item.additionalNotes).toBe(additionalNotes);
      expect(item.architectureNotes).toBe(architectureNotes);
    });

    it('should default execution plan fields to undefined', () => {
      const item = WorkItem.create(createTestProps());
      expect(item.files).toBeUndefined();
      expect(item.testCases).toBeUndefined();
      expect(item.additionalNotes).toBeUndefined();
      expect(item.architectureNotes).toBeUndefined();
    });

    it('should update files via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const newFiles = ['src/new.ts'];
      const result = item.updateDetails({ files: newFiles });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.files).toEqual(newFiles);
      }
    });

    it('should update testCases via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const newTestCases = 'new test code';
      const result = item.updateDetails({ testCases: newTestCases });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.testCases).toBe(newTestCases);
      }
    });

    it('should update additionalNotes via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const newNotes = 'updated notes';
      const result = item.updateDetails({ additionalNotes: newNotes });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.additionalNotes).toBe(newNotes);
      }
    });

    it('should update architectureNotes via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const newArchNotes = 'clean architecture';
      const result = item.updateDetails({ architectureNotes: newArchNotes });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.architectureNotes).toBe(newArchNotes);
      }
    });

    it('should update multiple execution plan fields together', () => {
      const item = WorkItem.create(createTestProps());
      const files = ['src/updated.ts'];
      const testCases = 'updated test';
      const result = item.updateDetails({ files, testCases });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.files).toEqual(files);
        expect(result.value.testCases).toBe(testCases);
      }
    });

    it('should preserve existing execution plan fields when updating others', () => {
      const initialFiles = ['src/original.ts'];
      const initialTestCases = 'original test';
      const item = WorkItem.create(
        createTestProps({ files: initialFiles, testCases: initialTestCases }),
      );
      const result = item.updateDetails({ description: 'New description' });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.files).toEqual(initialFiles);
        expect(result.value.testCases).toBe(initialTestCases);
        expect(result.value.description).toBe('New description');
      }
    });

    it('should defensively copy files array', () => {
      const files = ['src/file.ts'];
      const item = WorkItem.create(createTestProps({ files }));
      files.push('src/modified.ts');
      expect(item.files).toEqual(['src/file.ts']);
      expect(item.files).not.toContain('src/modified.ts');
    });

    it('should return readonly files array', () => {
      const files = ['src/file.ts'];
      const item = WorkItem.create(createTestProps({ files }));
      const retrievedFiles = item.files;
      expect(retrievedFiles).toEqual(['src/file.ts']);
      // TypeScript should prevent: retrievedFiles.push('new.ts')
    });
  });

  describe('immutability', () => {
    it('should return a new instance on mutation', () => {
      const item = WorkItem.create(createTestProps());
      const result = item.markReady();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).not.toBe(item);
        expect(item.status.isDraft).toBe(true);
        expect(result.value.status.isReady).toBe(true);
      }
    });

    it('should update updatedAt on mutation', () => {
      const past = new Date('2024-01-01');
      const item = WorkItem.create(createTestProps({ updatedAt: past }));
      const result = item.markReady();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.updatedAt.getTime()).toBeGreaterThan(
          past.getTime(),
        );
      }
    });

    it('should preserve createdAt on mutation', () => {
      const created = new Date('2024-01-01');
      const item = WorkItem.create(createTestProps({ createdAt: created }));
      const result = item.markReady();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.createdAt).toEqual(created);
      }
    });
  });
});
