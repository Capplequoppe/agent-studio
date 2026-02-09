import { describe, expect, it } from 'vitest';
import type { DomainError } from '../shared/errors/domain-errors.js';
import type { Result } from '../shared/result.js';
import { isErr, isOk } from '../shared/result.js';
import { Epic } from './epic.entity.js';
import type { PlanProps } from './plan.aggregate.js';
import { Plan } from './plan.aggregate.js';
import { EpicId } from './value-objects/epic-id.js';
import { EpicStatus } from './value-objects/epic-status.js';
import { PlanId } from './value-objects/plan-id.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { RemoteRef } from './value-objects/remote-ref.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';
import { TaskRef } from './value-objects/task-ref.js';
import { WorkItemBody } from './value-objects/work-item-body.vo.js';
import { WorkItemId } from './value-objects/work-item-id.js';
import { WorkItemPriority } from './value-objects/work-item-priority.js';
import { WorkItemStatus } from './value-objects/work-item-status.js';
import { WorkItem } from './work-item.entity.js';

function createTitle(value: string): PlanTitle {
  const result = PlanTitle.create(value);
  if (!result.ok) throw new Error(`Failed to create title: ${value}`);
  return result.value;
}

function createTestPlanProps(overrides?: Partial<PlanProps>): PlanProps {
  return {
    id: PlanId.generate(),
    title: createTitle('Test Plan'),
    description: 'Test plan description',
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

function createEpic(overrides?: {
  id?: EpicId;
  parentEpicRef?: EpicId;
  order?: number;
}): Epic {
  return Epic.create({
    id: overrides?.id ?? EpicId.generate(),
    title: createTitle('Test Epic'),
    description: 'Epic description',
    status: EpicStatus.draft(),
    order: overrides?.order ?? 1,
    parentEpicRef: overrides?.parentEpicRef,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function createWorkItem(
  epicRef: EpicId,
  overrides?: { id?: WorkItemId },
): WorkItem {
  const bodyResult = WorkItemBody.create('Work item description');
  if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');

  return WorkItem.create({
    id: overrides?.id ?? WorkItemId.generate(),
    title: createTitle('Test Work Item'),
    description: 'Work item description',
    status: WorkItemStatus.draft(),
    priority: WorkItemPriority.medium(),
    epicRef,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: [],
    body: bodyResult.value,
    metadata: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function completeWorkItem(
  plan: Plan,
  workItemId: WorkItemId,
): Result<Plan, DomainError> {
  // draft -> ready
  let r = plan.updateWorkItem(workItemId, (w) => w.markReady());
  if (!isOk(r)) return r;

  // ready -> in_progress
  const taskRefResult = TaskRef.create(workItemId.value);
  if (!isOk(taskRefResult)) return taskRefResult;
  r = r.value.updateWorkItem(workItemId, (w) => w.start(taskRefResult.value));
  if (!isOk(r)) return r;

  // in_progress -> completed
  return r.value.updateWorkItem(workItemId, (w) => w.complete());
}

describe('Plan', () => {
  describe('create', () => {
    it('should create a valid plan', () => {
      const plan = Plan.create(createTestPlanProps());
      expect(plan.title.value).toBe('Test Plan');
      expect(plan.description).toBe('Test plan description');
      expect(plan.epics).toHaveLength(0);
      expect(plan.workItems).toHaveLength(0);
      expect(plan.dependencies).toHaveLength(0);
      expect(plan.version).toBe(0);
    });
  });

  describe('epic management', () => {
    it('should add an epic', () => {
      const plan = Plan.create(createTestPlanProps());
      const epic = createEpic();
      const result = plan.addEpic(epic);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.epics).toHaveLength(1);
        expect(result.value.epics[0]?.id.equals(epic.id)).toBe(true);
      }
    });

    it('should reject duplicate epic ID', () => {
      const epicId = EpicId.generate();
      const plan = Plan.create(createTestPlanProps());
      const epic1 = createEpic({ id: epicId });
      const addResult = plan.addEpic(epic1);
      expect(isOk(addResult)).toBe(true);
      if (!isOk(addResult)) return;

      const epic2 = createEpic({ id: epicId });
      const result = addResult.value.addEpic(epic2);
      expect(isErr(result)).toBe(true);
    });

    it('should add child epic when parent exists', () => {
      const parentEpic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(parentEpic);
      expect(isOk(r1)).toBe(true);
      if (!isOk(r1)) return;

      const childEpic = createEpic({ parentEpicRef: parentEpic.id });
      const r2 = r1.value.addEpic(childEpic);
      expect(isOk(r2)).toBe(true);
      if (isOk(r2)) {
        expect(r2.value.epics).toHaveLength(2);
      }
    });

    it('should reject child epic when parent does not exist', () => {
      const plan = Plan.create(createTestPlanProps());
      const childEpic = createEpic({ parentEpicRef: EpicId.generate() });
      const result = plan.addEpic(childEpic);
      expect(isErr(result)).toBe(true);
    });

    it('should remove epic without work items', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      expect(isOk(r1)).toBe(true);
      if (!isOk(r1)) return;

      const result = r1.value.removeEpic(epic.id);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.epics).toHaveLength(0);
      }
    });

    it('should reject removing epic with work items', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      expect(isOk(r1)).toBe(true);
      if (!isOk(r1)) return;

      const workItem = createWorkItem(epic.id);
      const r2 = r1.value.addWorkItem(workItem);
      expect(isOk(r2)).toBe(true);
      if (!isOk(r2)) return;

      const result = r2.value.removeEpic(epic.id);
      expect(isErr(result)).toBe(true);
    });

    it('should reject removing epic with children', () => {
      const parent = createEpic();
      const child = createEpic({ parentEpicRef: parent.id });
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(parent);
      if (!isOk(r1)) return;
      const r2 = r1.value.addEpic(child);
      if (!isOk(r2)) return;

      const result = r2.value.removeEpic(parent.id);
      expect(isErr(result)).toBe(true);
    });

    it('should return root epics', () => {
      const root1 = createEpic({ order: 1 });
      const root2 = createEpic({ order: 2 });
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(root1);
      if (!isOk(r1)) return;
      const r2 = r1.value.addEpic(root2);
      if (!isOk(r2)) return;

      const child = createEpic({ parentEpicRef: root1.id });
      const r3 = r2.value.addEpic(child);
      if (!isOk(r3)) return;

      const roots = r3.value.getRootEpics();
      expect(roots).toHaveLength(2);
    });

    it('should return child epics', () => {
      const parent = createEpic();
      const child1 = createEpic({ parentEpicRef: parent.id, order: 1 });
      const child2 = createEpic({ parentEpicRef: parent.id, order: 2 });
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(parent);
      if (!isOk(r1)) return;
      const r2 = r1.value.addEpic(child1);
      if (!isOk(r2)) return;
      const r3 = r2.value.addEpic(child2);
      if (!isOk(r3)) return;

      const children = r3.value.getChildEpics(parent.id);
      expect(children).toHaveLength(2);
    });

    it('should update epic via updater', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) return;

      const result = r1.value.updateEpic(epic.id, (e) => e.activate());
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.getEpic(epic.id)?.status.isActive).toBe(true);
      }
    });
  });

  describe('work item management', () => {
    it('should add a work item to existing epic', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) return;

      const workItem = createWorkItem(epic.id);
      const result = r1.value.addWorkItem(workItem);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.workItems).toHaveLength(1);
      }
    });

    it('should reject work item for non-existent epic', () => {
      const plan = Plan.create(createTestPlanProps());
      const workItem = createWorkItem(EpicId.generate());
      const result = plan.addWorkItem(workItem);
      expect(isErr(result)).toBe(true);
    });

    it('should find work item by task ref', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) return;

      const workItem = createWorkItem(epic.id);
      const r2 = r1.value.addWorkItem(workItem);
      if (!isOk(r2)) return;

      // Start the work item to get a taskRef
      const taskRefResult = TaskRef.create('my-task-123');
      if (!isOk(taskRefResult)) return;

      const r3 = r2.value.updateWorkItem(workItem.id, (w) => {
        const readyResult = w.markReady();
        if (!readyResult.ok) return readyResult;
        return readyResult.value.start(taskRefResult.value);
      });
      if (!isOk(r3)) return;

      const found = r3.value.getWorkItemByTaskRef(taskRefResult.value);
      expect(found).toBeDefined();
      expect(found?.id.equals(workItem.id)).toBe(true);
    });

    it('should remove work item and clean up dependencies', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) return;

      const w1 = createWorkItem(epic.id);
      const w2 = createWorkItem(epic.id);
      const r2 = r1.value.addWorkItem(w1);
      if (!isOk(r2)) return;
      const r3 = r2.value.addWorkItem(w2);
      if (!isOk(r3)) return;
      const r4 = r3.value.addDependency(w1.id, w2.id);
      if (!isOk(r4)) return;
      expect(r4.value.dependencies).toHaveLength(1);

      const result = r4.value.removeWorkItem(w1.id);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.workItems).toHaveLength(1);
        expect(result.value.dependencies).toHaveLength(0);
      }
    });

    it('should get work items by epic', () => {
      const epic1 = createEpic();
      const epic2 = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(epic1);
      if (!isOk(r1)) return;
      const r2 = r1.value.addEpic(epic2);
      if (!isOk(r2)) return;

      const w1 = createWorkItem(epic1.id);
      const w2 = createWorkItem(epic1.id);
      const w3 = createWorkItem(epic2.id);
      const r3 = r2.value.addWorkItem(w1);
      if (!isOk(r3)) return;
      const r4 = r3.value.addWorkItem(w2);
      if (!isOk(r4)) return;
      const r5 = r4.value.addWorkItem(w3);
      if (!isOk(r5)) return;

      expect(r5.value.getWorkItemsByEpic(epic1.id)).toHaveLength(2);
      expect(r5.value.getWorkItemsByEpic(epic2.id)).toHaveLength(1);
    });
  });

  describe('dependency management', () => {
    function planWithTwoWorkItems() {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const w1 = createWorkItem(epic.id);
      const w2 = createWorkItem(epic.id);

      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) throw new Error('addEpic failed');
      const r2 = r1.value.addWorkItem(w1);
      if (!isOk(r2)) throw new Error('addWorkItem w1 failed');
      const r3 = r2.value.addWorkItem(w2);
      if (!isOk(r3)) throw new Error('addWorkItem w2 failed');

      return { plan: r3.value, w1, w2, epic };
    }

    it('should add a valid dependency', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      const result = plan.addDependency(w1.id, w2.id);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.dependencies).toHaveLength(1);
      }
    });

    it('should reject self-dependency', () => {
      const { plan, w1 } = planWithTwoWorkItems();
      const result = plan.addDependency(w1.id, w1.id);
      expect(isErr(result)).toBe(true);
    });

    it('should reject duplicate dependency', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      const r1 = plan.addDependency(w1.id, w2.id);
      if (!isOk(r1)) return;

      const result = r1.value.addDependency(w1.id, w2.id);
      expect(isErr(result)).toBe(true);
    });

    it('should reject circular dependency', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      // w1 -> w2
      const r1 = plan.addDependency(w1.id, w2.id);
      if (!isOk(r1)) return;

      // w2 -> w1 would create cycle
      const result = r1.value.addDependency(w2.id, w1.id);
      expect(isErr(result)).toBe(true);
    });

    it('should detect transitive circular dependency', () => {
      const epic = createEpic();
      const plan = Plan.create(createTestPlanProps());
      const w1 = createWorkItem(epic.id);
      const w2 = createWorkItem(epic.id);
      const w3 = createWorkItem(epic.id);

      const r1 = plan.addEpic(epic);
      if (!isOk(r1)) return;
      const r2 = r1.value.addWorkItem(w1);
      if (!isOk(r2)) return;
      const r3 = r2.value.addWorkItem(w2);
      if (!isOk(r3)) return;
      const r4 = r3.value.addWorkItem(w3);
      if (!isOk(r4)) return;

      // w1 -> w2 -> w3
      const r5 = r4.value.addDependency(w1.id, w2.id);
      if (!isOk(r5)) return;
      const r6 = r5.value.addDependency(w2.id, w3.id);
      if (!isOk(r6)) return;

      // w3 -> w1 would create transitive cycle
      const result = r6.value.addDependency(w3.id, w1.id);
      expect(isErr(result)).toBe(true);
    });

    it('should return blockers for a work item', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      // w1 depends on w2 (w2 blocks w1)
      const r1 = plan.addDependency(w1.id, w2.id);
      if (!isOk(r1)) return;

      const blockers = r1.value.getBlockers(w1.id);
      expect(blockers).toHaveLength(1);
      expect(blockers[0]?.id.equals(w2.id)).toBe(true);
    });

    it('should return items blocked by a work item', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      // w1 depends on w2 (w2 blocks w1)
      const r1 = plan.addDependency(w1.id, w2.id);
      if (!isOk(r1)) return;

      const blocked = r1.value.getBlockedBy(w2.id);
      expect(blocked).toHaveLength(1);
      expect(blocked[0]?.id.equals(w1.id)).toBe(true);
    });

    it('should remove dependency', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      const r1 = plan.addDependency(w1.id, w2.id);
      if (!isOk(r1)) return;

      const result = r1.value.removeDependency(w1.id, w2.id);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.dependencies).toHaveLength(0);
      }
    });

    it('should reject removing non-existent dependency', () => {
      const { plan, w1, w2 } = planWithTwoWorkItems();
      const result = plan.removeDependency(w1.id, w2.id);
      expect(isErr(result)).toBe(true);
    });
  });

  describe('unblocked item queries', () => {
    describe('getUnblockedWorkItems', () => {
      it('should return work items with all blockers completed', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wB depends on wA (wA blocks wB)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        // Mark wA as completed
        r = completeWorkItem(r.value, wA.id);
        if (!isOk(r)) return;

        const unblocked = r.value.getUnblockedWorkItems();

        // wA is completed, wB has completed blocker, wC has no blockers
        expect(unblocked.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wB.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wC.id))).toBe(true);
      });

      it('should handle transitive dependencies correctly', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wC depends on wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wB.id);
        if (!isOk(r)) return;

        // Mark wA as completed
        r = completeWorkItem(r.value, wA.id);
        if (!isOk(r)) return;

        const unblocked = r.value.getUnblockedWorkItems();

        // wA is completed, wB's blocker is complete so wB is unblocked
        // wC's blocker (wB) is not complete, so wC is blocked
        expect(unblocked.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wB.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wC.id))).toBe(false);
      });

      it('should return all items when no dependencies exist', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        const unblocked = r.value.getUnblockedWorkItems();
        expect(unblocked).toHaveLength(3);
      });

      it('should handle diamond dependency pattern', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id); // foundation
        const wB = createWorkItem(epic.id); // depends on A
        const wC = createWorkItem(epic.id); // depends on A
        const wD = createWorkItem(epic.id); // depends on B and C

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wD);
        if (!isOk(r)) return;

        // Create diamond: D depends on B and C, both depend on A
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wB.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wC.id);
        if (!isOk(r)) return;

        // Complete wA
        r = completeWorkItem(r.value, wA.id);
        if (!isOk(r)) return;

        let unblocked = r.value.getUnblockedWorkItems();
        // wA complete, wB and wC unblocked, wD still blocked
        expect(unblocked.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wB.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wC.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wD.id))).toBe(false);

        // Complete wB and wC
        r = completeWorkItem(r.value, wB.id);
        if (!isOk(r)) return;
        r = completeWorkItem(r.value, wC.id);
        if (!isOk(r)) return;

        unblocked = r.value.getUnblockedWorkItems();
        // Now wD is unblocked
        expect(unblocked.some((w) => w.id.equals(wD.id))).toBe(true);
      });

      it('should return empty array when all items are blocked', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA (wA is not complete)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        // wA depends on wB (creating circular dependency is prevented, but test incomplete blockers)
        const unblocked = r.value.getUnblockedWorkItems();
        // wA has no blockers, wB is blocked
        expect(unblocked.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(unblocked.some((w) => w.id.equals(wB.id))).toBe(false);
      });
    });

    describe('isWorkItemBlocked', () => {
      it('should return true when work item has incomplete blockers', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA (wA incomplete)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        expect(r.value.isWorkItemBlocked(wB.id)).toBe(true);
      });

      it('should return false when all blockers are completed', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        // Complete wA
        r = completeWorkItem(r.value, wA.id);
        if (!isOk(r)) return;

        expect(r.value.isWorkItemBlocked(wB.id)).toBe(false);
      });

      it('should return false when work item has no dependencies', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;

        expect(r.value.isWorkItemBlocked(wA.id)).toBe(false);
      });

      it('should handle transitive dependencies', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wC depends on wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wB.id);
        if (!isOk(r)) return;

        // Only direct blockers matter for isWorkItemBlocked
        expect(r.value.isWorkItemBlocked(wC.id)).toBe(true); // wB is incomplete
        expect(r.value.isWorkItemBlocked(wB.id)).toBe(true); // wA is incomplete
      });
    });

    describe('getTransitiveBlockers', () => {
      it('should return all direct and indirect blockers', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wC depends on wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wB.id);
        if (!isOk(r)) return;

        const blockers = r.value.getTransitiveBlockers(wC.id);
        expect(blockers).toHaveLength(2);
        expect(blockers.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wB.id))).toBe(true);
      });

      it('should handle diamond dependency pattern', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);
        const wD = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wD);
        if (!isOk(r)) return;

        // D depends on B and C, both depend on A
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wB.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wC.id);
        if (!isOk(r)) return;

        const blockers = r.value.getTransitiveBlockers(wD.id);
        // Should include A, B, C (no duplicates)
        expect(blockers).toHaveLength(3);
        expect(blockers.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wB.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wC.id))).toBe(true);
      });

      it('should return empty array when no blockers exist', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;

        const blockers = r.value.getTransitiveBlockers(wA.id);
        expect(blockers).toHaveLength(0);
      });

      it('should not include the work item itself', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        const blockers = r.value.getTransitiveBlockers(wB.id);
        expect(blockers).toHaveLength(1);
        expect(blockers.some((w) => w.id.equals(wB.id))).toBe(false);
      });

      it('should handle complex multi-path dependency graph', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);
        const wD = createWorkItem(epic.id);
        const wE = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wD);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wE);
        if (!isOk(r)) return;

        // E depends on D and C
        // D depends on B and C
        // B depends on A
        // C depends on A
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wB.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wC.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wE.id, wD.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wE.id, wC.id);
        if (!isOk(r)) return;

        const blockers = r.value.getTransitiveBlockers(wE.id);
        // Should include A, B, C, D
        expect(blockers).toHaveLength(4);
        expect(blockers.some((w) => w.id.equals(wA.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wB.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wC.id))).toBe(true);
        expect(blockers.some((w) => w.id.equals(wD.id))).toBe(true);
      });
    });

    describe('getDependencyGraph', () => {
      it('should return graph with all work items and dependencies', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        const graph = r.value.getDependencyGraph();

        expect(graph.nodes).toHaveLength(2);
        expect(graph.edges).toHaveLength(1);
        expect(graph.nodes.some((n) => n.workItemId === wA.id.value)).toBe(
          true,
        );
        expect(graph.nodes.some((n) => n.workItemId === wB.id.value)).toBe(
          true,
        );
        expect(graph.edges[0]?.fromId).toBe(wB.id.value);
        expect(graph.edges[0]?.toId).toBe(wA.id.value);
      });

      it('should return empty graph when no work items exist', () => {
        const plan = Plan.create(createTestPlanProps());

        const graph = plan.getDependencyGraph();

        expect(graph.nodes).toHaveLength(0);
        expect(graph.edges).toHaveLength(0);
      });

      it('should correctly mark blocked status in nodes', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA (not completed)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        const graph = r.value.getDependencyGraph();

        const nodeA = graph.nodes.find((n) => n.workItemId === wA.id.value);
        const nodeB = graph.nodes.find((n) => n.workItemId === wB.id.value);

        expect(nodeA?.isBlocked).toBe(false); // wA has no dependencies
        expect(nodeB?.isBlocked).toBe(true); // wB depends on incomplete wA
      });

      it('should include all work items even without dependencies', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        const graph = r.value.getDependencyGraph();

        expect(graph.nodes).toHaveLength(3);
        expect(graph.edges).toHaveLength(0);
        expect(graph.nodes.every((n) => !n.isBlocked)).toBe(true);
      });

      it('should handle complex dependency graph with diamond pattern', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);
        const wD = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wD);
        if (!isOk(r)) return;

        // Diamond: D depends on B and C, both depend on A
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wB.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wD.id, wC.id);
        if (!isOk(r)) return;

        const graph = r.value.getDependencyGraph();

        expect(graph.nodes).toHaveLength(4);
        expect(graph.edges).toHaveLength(4);

        // Verify structure using graph methods
        const nodeD = graph.nodes.find((n) => n.workItemId === wD.id.value);
        expect(nodeD?.isBlocked).toBe(true);

        // Verify D can reach A through the graph
        expect(graph.hasPath(wD.id.value, wA.id.value)).toBe(true);
      });
    });
  });

  describe('status validation rules', () => {
    describe('canStartWorkItem', () => {
      it('should return error when work item has incomplete blockers', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA (wA incomplete)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        const result = r.value.canStartWorkItem(wB.id);
        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error.message).toContain('blocked');
        }
      });

      it('should return ok(true) when all blockers are completed', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        // Complete wA
        r = completeWorkItem(r.value, wA.id);
        if (!isOk(r)) return;

        const result = r.value.canStartWorkItem(wB.id);
        expect(isOk(result)).toBe(true);
        if (isOk(result)) {
          expect(result.value).toBe(true);
        }
      });

      it('should return ok(true) when work item has no dependencies', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;

        const result = r.value.canStartWorkItem(wA.id);
        expect(isOk(result)).toBe(true);
        if (isOk(result)) {
          expect(result.value).toBe(true);
        }
      });

      it('should return error when work item does not exist', () => {
        const plan = Plan.create(createTestPlanProps());
        const invalidId = WorkItemId.generate();

        const result = plan.canStartWorkItem(invalidId);
        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error.message).toContain('not found');
        }
      });

      it('should include blocker IDs in error message', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;

        // wB depends on wA (wA incomplete)
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;

        const result = r.value.canStartWorkItem(wB.id);
        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error.message).toContain(wA.id.value);
        }
      });

      it('should check transitive blockers', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wC depends on wB depends on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wB.id);
        if (!isOk(r)) return;

        // wC should be blocked even though only direct blocker is wB
        const result = r.value.canStartWorkItem(wC.id);
        expect(isErr(result)).toBe(true);
      });
    });

    describe('canCompleteWorkItem', () => {
      it('should return ok(true) even when dependents are incomplete', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);
        const wB = createWorkItem(epic.id);
        const wC = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wB);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wC);
        if (!isOk(r)) return;

        // wB and wC depend on wA
        r = r.value.addDependency(wB.id, wA.id);
        if (!isOk(r)) return;
        r = r.value.addDependency(wC.id, wA.id);
        if (!isOk(r)) return;

        const result = r.value.canCompleteWorkItem(wA.id);
        expect(isOk(result)).toBe(true);
        if (isOk(result)) {
          expect(result.value).toBe(true);
        }
      });

      it('should return ok(true) for valid work item', () => {
        const epic = createEpic();
        const plan = Plan.create(createTestPlanProps());
        const wA = createWorkItem(epic.id);

        let r = plan.addEpic(epic);
        if (!isOk(r)) return;
        r = r.value.addWorkItem(wA);
        if (!isOk(r)) return;

        const result = r.value.canCompleteWorkItem(wA.id);
        expect(isOk(result)).toBe(true);
      });

      it('should return error when work item does not exist', () => {
        const plan = Plan.create(createTestPlanProps());
        const invalidId = WorkItemId.generate();

        const result = plan.canCompleteWorkItem(invalidId);
        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error.message).toContain('not found');
        }
      });
    });
  });

  describe('hierarchy queries', () => {
    it('should traverse epic hierarchy', () => {
      const root = createEpic();
      const child1 = createEpic({ parentEpicRef: root.id });
      const child2 = createEpic({ parentEpicRef: root.id });
      const grandchild = createEpic({ parentEpicRef: child1.id });

      const plan = Plan.create(createTestPlanProps());
      const r1 = plan.addEpic(root);
      if (!isOk(r1)) return;
      const r2 = r1.value.addEpic(child1);
      if (!isOk(r2)) return;
      const r3 = r2.value.addEpic(child2);
      if (!isOk(r3)) return;
      const r4 = r3.value.addEpic(grandchild);
      if (!isOk(r4)) return;

      const hierarchy = r4.value.getEpicHierarchy(root.id);
      expect(hierarchy).toHaveLength(3); // child1, child2, grandchild
    });
  });

  describe('optimistic concurrency', () => {
    it('should increment version on every mutation', () => {
      const plan = Plan.create(createTestPlanProps({ version: 0 }));
      expect(plan.version).toBe(0);

      const epic = createEpic();
      const r1 = plan.addEpic(epic);
      expect(isOk(r1)).toBe(true);
      if (!isOk(r1)) return;
      expect(r1.value.version).toBe(1);

      const workItem = createWorkItem(epic.id);
      const r2 = r1.value.addWorkItem(workItem);
      expect(isOk(r2)).toBe(true);
      if (!isOk(r2)) return;
      expect(r2.value.version).toBe(2);

      const updated = r2.value.updateDetails({ description: 'Updated' });
      expect(updated.version).toBe(3);
    });

    it('should increment version on linkRemote', () => {
      const plan = Plan.create(createTestPlanProps({ version: 5 }));
      const remoteRefResult = RemoteRef.create('gitlab', 'proj', '1');
      if (!isOk(remoteRefResult)) return;

      const updated = plan.linkRemote(remoteRefResult.value);
      expect(updated.version).toBe(6);
    });
  });

  describe('plan-level operations', () => {
    it('should update title and description', () => {
      const plan = Plan.create(createTestPlanProps());
      const newTitle = createTitle('Updated Plan');
      const updated = plan.updateDetails({
        title: newTitle,
        description: 'New desc',
      });
      expect(updated.title.value).toBe('Updated Plan');
      expect(updated.description).toBe('New desc');
    });

    it('should link remote reference', () => {
      const plan = Plan.create(createTestPlanProps());
      const remoteRefResult = RemoteRef.create(
        'github',
        'my-repo',
        'milestone-1',
      );
      if (!isOk(remoteRefResult)) return;

      const updated = plan.linkRemote(remoteRefResult.value);
      expect(updated.remoteRef?.provider).toBe('github');
    });
  });

  describe('immutability', () => {
    it('should not mutate original plan', () => {
      const plan = Plan.create(createTestPlanProps());
      const epic = createEpic();
      const result = plan.addEpic(epic);
      expect(isOk(result)).toBe(true);
      expect(plan.epics).toHaveLength(0);
    });
  });
});
