import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Epic, type EpicProps } from '../../../domain/planning/epic.entity.js';
import {
  Plan,
  type PlanProps,
} from '../../../domain/planning/plan.aggregate.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { TaskRef } from '../../../domain/planning/value-objects/task-ref.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import {
  WorkItem,
  type WorkItemProps,
} from '../../../domain/planning/work-item.entity.js';
import { ConcurrentModificationError } from '../errors/persistence-errors.js';
import { PlanJsonRepository } from './plan-json.repository.js';

function createEpicProps(overrides?: Partial<EpicProps>): EpicProps {
  const titleResult = PlanTitle.create('Test Epic');
  if (!titleResult.ok) throw new Error('Failed to create title');

  return {
    id: EpicId.generate(),
    title: titleResult.value,
    description: 'A test epic',
    status: EpicStatus.draft(),
    order: 0,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function createWorkItemProps(
  epicRef: EpicId,
  overrides?: Partial<WorkItemProps>,
): WorkItemProps {
  const titleResult = PlanTitle.create('Test Work Item');
  if (!titleResult.ok) throw new Error('Failed to create title');

  const bodyResult = WorkItemBody.create('A test work item');
  if (!bodyResult.ok) throw new Error('Failed to create body');

  const props: WorkItemProps = {
    id: WorkItemId.generate(),
    title: titleResult.value,
    description: 'A test work item',
    status: WorkItemStatus.draft(),
    priority: WorkItemPriority.default(),
    epicRef,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: [],
    body: bodyResult.value,
    metadata: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };

  return props;
}

function createPlanProps(overrides?: Partial<PlanProps>): PlanProps {
  const titleResult = PlanTitle.create('Test Plan');
  if (!titleResult.ok) throw new Error('Failed to create title');

  return {
    id: PlanId.generate(),
    title: titleResult.value,
    description: 'A test plan',
    epics: [],
    workItems: [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
    version: 0,
    ...overrides,
  };
}

describe('PlanJsonRepository', () => {
  let tempDir: string;
  let repository: PlanJsonRepository;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'plan-repo-test-'));
    repository = new PlanJsonRepository(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('save and findById', () => {
    it('should save and retrieve a plan', async () => {
      const plan = Plan.create(createPlanProps());
      await repository.save(plan);

      const retrieved = await repository.findById(plan.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(plan.id.value);
      expect(retrieved?.title.value).toBe(plan.title.value);
      expect(retrieved?.description).toBe(plan.description);
      expect(retrieved?.version).toBe(0);
    });

    it('should save plan with epics and work items', async () => {
      const epic = Epic.create(createEpicProps());
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          acceptanceCriteria: ['AC1', 'AC2'],
        }),
      );

      const plan = Plan.create(
        createPlanProps({
          epics: [epic],
          workItems: [workItem],
        }),
      );
      await repository.save(plan);

      const retrieved = await repository.findById(plan.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.epics).toHaveLength(1);
      expect(retrieved?.workItems).toHaveLength(1);
      expect(retrieved?.workItems[0]?.acceptanceCriteria).toEqual([
        'AC1',
        'AC2',
      ]);
    });

    it('should return null for non-existent plan', async () => {
      const nonExistentId = PlanId.generate();
      const retrieved = await repository.findById(nonExistentId);
      expect(retrieved).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all plans', async () => {
      const plan1 = Plan.create(createPlanProps());
      const plan2 = Plan.create(createPlanProps());

      await repository.save(plan1);
      await repository.save(plan2);

      const allPlans = await repository.findAll();
      expect(allPlans).toHaveLength(2);
    });

    it('should return empty array when no plans exist', async () => {
      const allPlans = await repository.findAll();
      expect(allPlans).toHaveLength(0);
    });
  });

  describe('findByWorkItemTaskRef', () => {
    it('should find plan containing work item with matching task ref', async () => {
      const taskRefResult = TaskRef.create('task-abc-123');
      if (!taskRefResult.ok) throw new Error('Failed to create task ref');

      const epic = Epic.create(createEpicProps());
      const workItem = WorkItem.create(
        createWorkItemProps(epic.id, {
          status: WorkItemStatus.inProgress(),
          taskRef: taskRefResult.value,
        }),
      );

      const plan = Plan.create(
        createPlanProps({
          epics: [epic],
          workItems: [workItem],
        }),
      );
      await repository.save(plan);

      const retrieved = await repository.findByWorkItemTaskRef(
        taskRefResult.value,
      );
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(plan.id.value);
    });

    it('should return null when no work item has matching task ref', async () => {
      const taskRefResult = TaskRef.create('nonexistent-ref');
      if (!taskRefResult.ok) throw new Error('Failed to create task ref');

      const retrieved = await repository.findByWorkItemTaskRef(
        taskRefResult.value,
      );
      expect(retrieved).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete a plan', async () => {
      const plan = Plan.create(createPlanProps());
      await repository.save(plan);

      let retrieved = await repository.findById(plan.id);
      expect(retrieved).not.toBeNull();

      await repository.delete(plan.id);

      retrieved = await repository.findById(plan.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('update existing plan', () => {
    it('should update an existing plan via save', async () => {
      const plan = Plan.create(createPlanProps());
      await repository.save(plan);

      const updatedPlan = plan.updateDetails({
        description: 'Updated description',
      });

      await repository.save(updatedPlan);

      const retrieved = await repository.findById(plan.id);
      expect(retrieved?.description).toBe('Updated description');
      expect(retrieved?.version).toBe(1);
    });
  });

  describe('optimistic concurrency', () => {
    it('should reject save when version is stale', async () => {
      const plan = Plan.create(createPlanProps());
      await repository.save(plan);

      // Simulate concurrent modification: update plan through another path
      const updated1 = plan.updateDetails({
        description: 'First update',
      });
      await repository.save(updated1);

      // Now try to save from the original (stale) plan
      const staleUpdate = plan.updateDetails({
        description: 'Stale update',
      });

      await expect(repository.save(staleUpdate)).rejects.toThrow(
        ConcurrentModificationError,
      );
    });

    it('should allow sequential updates with correct versions', async () => {
      const plan = Plan.create(createPlanProps());
      await repository.save(plan);

      const v1 = plan.updateDetails({ description: 'V1' });
      await repository.save(v1);

      const v2 = v1.updateDetails({ description: 'V2' });
      await repository.save(v2);

      const retrieved = await repository.findById(plan.id);
      expect(retrieved?.description).toBe('V2');
      expect(retrieved?.version).toBe(2);
    });
  });

  describe('date serialization', () => {
    it('should preserve date values', async () => {
      const now = new Date();
      const plan = Plan.create(
        createPlanProps({ createdAt: now, updatedAt: now }),
      );
      await repository.save(plan);

      const retrieved = await repository.findById(plan.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.createdAt.toISOString()).toBe(now.toISOString());
    });
  });
});
