import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { EpicId } from './value-objects/epic-id.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { RemoteRef } from './value-objects/remote-ref.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';
import { TaskRef } from './value-objects/task-ref.js';
import { WorkItemBody } from './value-objects/work-item-body.vo.js';
import { WorkItemId } from './value-objects/work-item-id.js';
import { WorkItemMetadata } from './value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from './value-objects/work-item-priority.js';
import { WorkItemStatus } from './value-objects/work-item-status.js';
import type { WorkItemProps } from './work-item.entity.js';
import { WorkItem } from './work-item.entity.js';

function createTestProps(overrides?: Partial<WorkItemProps>): WorkItemProps {
  const titleResult = PlanTitle.create('Test Work Item');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const bodyResult = WorkItemBody.create('');
  if (!bodyResult.ok) throw new Error('Failed to create body');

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
    body: bodyResult.value,
    metadata: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };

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

  describe('body and metadata', () => {
    it('should create work item with body', () => {
      const bodyResult = WorkItemBody.create('# Implementation\n\nSteps here');
      expect(isOk(bodyResult)).toBe(true);
      if (!isOk(bodyResult)) return;

      const item = WorkItem.create(createTestProps({ body: bodyResult.value }));
      expect(item.body.content).toBe('# Implementation\n\nSteps here');
    });

    it('should create work item with empty body by default', () => {
      const item = WorkItem.create(createTestProps());
      expect(item.body.content).toBe('');
    });

    it('should create work item without metadata', () => {
      const item = WorkItem.create(createTestProps());
      expect(item.metadata).toBeUndefined();
    });

    it('should create work item with execution-plan metadata', () => {
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/domain/entity.ts', 'src/domain/entity.test.ts'],
        testCases: 'describe("Entity", () => { it("should work", () => {}) })',
        additionalNotes: 'Be careful with database migrations',
        architectureNotes: 'Follow DDD patterns, use value objects',
      });
      expect(isOk(metadataResult)).toBe(true);
      if (!isOk(metadataResult)) return;

      const item = WorkItem.create(
        createTestProps({ metadata: metadataResult.value }),
      );
      expect(item.metadata?.templateType).toBe('execution-plan');

      const execData = item.getExecutionPlanMetadata();
      expect(execData).toBeDefined();
      expect(execData?.files).toEqual([
        'src/domain/entity.ts',
        'src/domain/entity.test.ts',
      ]);
      expect(execData?.testCases).toBe(
        'describe("Entity", () => { it("should work", () => {}) })',
      );
      expect(execData?.additionalNotes).toBe(
        'Be careful with database migrations',
      );
      expect(execData?.architectureNotes).toBe(
        'Follow DDD patterns, use value objects',
      );
    });

    it('should return undefined from getExecutionPlanMetadata when no metadata', () => {
      const item = WorkItem.create(createTestProps());
      expect(item.getExecutionPlanMetadata()).toBeUndefined();
    });

    it('should return undefined from getExecutionPlanMetadata for non-execution-plan type', () => {
      const metadataResult = WorkItemMetadata.create('other-template', {
        foo: 'bar',
      });
      expect(isOk(metadataResult)).toBe(true);
      if (!isOk(metadataResult)) return;

      const item = WorkItem.create(
        createTestProps({ metadata: metadataResult.value }),
      );
      expect(item.getExecutionPlanMetadata()).toBeUndefined();
    });

    it('should update body via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const newBodyResult = WorkItemBody.create('Updated body content');
      expect(isOk(newBodyResult)).toBe(true);
      if (!isOk(newBodyResult)) return;

      const result = item.updateDetails({ body: newBodyResult.value });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.body.content).toBe('Updated body content');
      }
    });

    it('should update metadata via updateDetails', () => {
      const item = WorkItem.create(createTestProps());
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/new.ts'],
      });
      expect(isOk(metadataResult)).toBe(true);
      if (!isOk(metadataResult)) return;

      const result = item.updateDetails({ metadata: metadataResult.value });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.metadata?.templateType).toBe('execution-plan');
        const execData = result.value.getExecutionPlanMetadata();
        expect(execData?.files).toEqual(['src/new.ts']);
      }
    });

    it('should preserve existing body when updating other fields', () => {
      const bodyResult = WorkItemBody.create('Original body');
      expect(isOk(bodyResult)).toBe(true);
      if (!isOk(bodyResult)) return;

      const item = WorkItem.create(createTestProps({ body: bodyResult.value }));
      const result = item.updateDetails({ description: 'New description' });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.body.content).toBe('Original body');
        expect(result.value.description).toBe('New description');
      }
    });

    it('should preserve existing metadata when updating other fields', () => {
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/original.ts'],
      });
      expect(isOk(metadataResult)).toBe(true);
      if (!isOk(metadataResult)) return;

      const item = WorkItem.create(
        createTestProps({ metadata: metadataResult.value }),
      );
      const result = item.updateDetails({ description: 'New description' });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const execData = result.value.getExecutionPlanMetadata();
        expect(execData?.files).toEqual(['src/original.ts']);
        expect(result.value.description).toBe('New description');
      }
    });

    it('should update body and metadata together', () => {
      const item = WorkItem.create(createTestProps());
      const bodyResult = WorkItemBody.create('New body');
      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/file.ts'],
      });
      expect(isOk(bodyResult)).toBe(true);
      expect(isOk(metadataResult)).toBe(true);
      if (!isOk(bodyResult) || !isOk(metadataResult)) return;

      const result = item.updateDetails({
        body: bodyResult.value,
        metadata: metadataResult.value,
      });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.body.content).toBe('New body');
        const execData = result.value.getExecutionPlanMetadata();
        expect(execData?.files).toEqual(['src/file.ts']);
      }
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
