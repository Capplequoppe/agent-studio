import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import type { PlanProps } from './plan.aggregate.js';
import { createPlan, reconstitutePlan } from './plan.factory.js';
import { PlanId } from './value-objects/plan-id.js';
import { PlanTitle } from './value-objects/plan-title.js';
import { SyncMetadata } from './value-objects/sync-metadata.js';

describe('PlanFactory', () => {
  describe('createPlan', () => {
    it('should create a valid plan', () => {
      const result = createPlan({
        title: 'My Plan',
        description: 'A test plan',
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.title.value).toBe('My Plan');
      expect(result.value.description).toBe('A test plan');
      expect(result.value.epics).toHaveLength(0);
      expect(result.value.workItems).toHaveLength(0);
      expect(result.value.dependencies).toHaveLength(0);
      expect(result.value.remoteRef).toBeUndefined();
      expect(result.value.syncMetadata.hasBeenSynced).toBe(false);
      expect(result.value.version).toBe(0);
    });

    it('should reject invalid title', () => {
      const result = createPlan({
        title: '',
        description: 'A test plan',
      });

      expect(isErr(result)).toBe(true);
    });

    it('should generate ID if not provided', () => {
      const result = createPlan({
        title: 'My Plan',
        description: 'A test plan',
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.id).toBeDefined();
    });

    it('should use provided ID', () => {
      const id = PlanId.generate();
      const result = createPlan({
        id: id.value,
        title: 'My Plan',
        description: 'A test plan',
      });

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.id.equals(id)).toBe(true);
    });

    it('should reject invalid ID', () => {
      const result = createPlan({
        id: 'not-a-uuid',
        title: 'My Plan',
        description: 'A test plan',
      });

      expect(isErr(result)).toBe(true);
    });
  });

  describe('reconstitutePlan', () => {
    it('should reconstitute from full props', () => {
      const titleResult = PlanTitle.create('Reconstituted Plan');
      if (!titleResult.ok) throw new Error('Failed to create title');

      const now = new Date();
      const props: PlanProps = {
        id: PlanId.generate(),
        title: titleResult.value,
        description: 'Reconstituted description',
        epics: [],
        workItems: [],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: now,
        updatedAt: now,
        version: 5,
      };

      const result = reconstitutePlan(props);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      expect(result.value.title.value).toBe('Reconstituted Plan');
      expect(result.value.description).toBe('Reconstituted description');
      expect(result.value.version).toBe(5);
    });
  });
});
