import { describe, expect, it } from 'vitest';
import type {
  DependencyResponseDto,
  EpicResponseDto,
  PlanResponseDto,
  WorkItemResponseDto,
} from '../../types/dtos';
import {
  PlanStatus,
  WorkItemPriority,
  WorkItemStatus,
} from '../../types/models';
import {
  toCreatePlanDto,
  toCreateWorkItemDto,
  toDependencies,
  toDependency,
  toEpic,
  toEpics,
  toPlan,
  toPlans,
  toUpdatePlanDto,
  toWorkItem,
  toWorkItems,
} from '../plan-mappers';

describe('Plan Mappers', () => {
  describe('toPlan', () => {
    it('transforms DTO to domain model', () => {
      const dto: PlanResponseDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        description: 'Description',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      const plan = toPlan(dto);

      expect(plan.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(plan.title).toBe('Test Plan');
      expect(plan.description).toBe('Description');
      expect(plan.status).toBe(PlanStatus.Active);
      expect(plan.createdAt).toBeInstanceOf(Date);
      expect(plan.updatedAt).toBeInstanceOf(Date);
      expect(plan.version).toBe(0);
    });

    it('handles optional description', () => {
      const dto: PlanResponseDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Plan',
        status: 'active',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
        version: 0,
      };

      const plan = toPlan(dto);

      expect(plan.description).toBeUndefined();
    });

    it('transforms all status values correctly', () => {
      const statuses: Array<'active' | 'completed' | 'archived'> = [
        'active',
        'completed',
        'archived',
      ];

      for (const status of statuses) {
        const dto: PlanResponseDto = {
          id: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Test',
          status,
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        };

        const plan = toPlan(dto);
        expect(plan.status).toBe(status);
      }
    });
  });

  describe('toEpic', () => {
    it('transforms DTO to domain model', () => {
      const dto: EpicResponseDto = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Epic',
        description: 'Epic Description',
        order: 0,
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
      };

      const epic = toEpic(dto);

      expect(epic.id).toBe('123e4567-e89b-12d3-a456-426614174001');
      expect(epic.planId).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(epic.title).toBe('Test Epic');
      expect(epic.description).toBe('Epic Description');
      expect(epic.order).toBe(0);
      expect(epic.createdAt).toBeInstanceOf(Date);
      expect(epic.updatedAt).toBeInstanceOf(Date);
    });

    it('handles optional parentEpicId', () => {
      const dto: EpicResponseDto = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Test Epic',
        order: 0,
        parentEpicId: '123e4567-e89b-12d3-a456-426614174002',
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
      };

      const epic = toEpic(dto);

      expect(epic.parentEpicId).toBe('123e4567-e89b-12d3-a456-426614174002');
    });
  });

  describe('toWorkItem', () => {
    it('transforms DTO to domain model', () => {
      const dto: WorkItemResponseDto = {
        id: '123e4567-e89b-12d3-a456-426614174003',
        planId: '123e4567-e89b-12d3-a456-426614174000',
        epicId: '123e4567-e89b-12d3-a456-426614174001',
        title: 'Test Work Item',
        status: 'ready',
        priority: 'high',
        body: 'Work item body',
        acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
        metadata: { key: 'value' },
        createdAt: '2026-02-09T12:00:00Z',
        updatedAt: '2026-02-09T12:00:00Z',
      };

      const workItem = toWorkItem(dto);

      expect(workItem.id).toBe('123e4567-e89b-12d3-a456-426614174003');
      expect(workItem.planId).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(workItem.epicId).toBe('123e4567-e89b-12d3-a456-426614174001');
      expect(workItem.title).toBe('Test Work Item');
      expect(workItem.status).toBe(WorkItemStatus.Ready);
      expect(workItem.priority).toBe(WorkItemPriority.High);
      expect(workItem.body).toBe('Work item body');
      expect(workItem.acceptanceCriteria).toEqual([
        'Criterion 1',
        'Criterion 2',
      ]);
      expect(workItem.metadata).toEqual({ key: 'value' });
      expect(workItem.createdAt).toBeInstanceOf(Date);
      expect(workItem.updatedAt).toBeInstanceOf(Date);
    });

    it('handles all status values', () => {
      const statuses: Array<
        'ready' | 'in_progress' | 'blocked' | 'completed' | 'failed'
      > = ['ready', 'in_progress', 'blocked', 'completed', 'failed'];

      for (const status of statuses) {
        const dto: WorkItemResponseDto = {
          id: '123e4567-e89b-12d3-a456-426614174003',
          planId: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Test',
          status,
          priority: 'medium',
          body: 'Body',
          acceptanceCriteria: [],
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
        };

        const workItem = toWorkItem(dto);
        expect(workItem.status).toBe(status);
      }
    });

    it('handles all priority values', () => {
      const priorities: Array<'low' | 'medium' | 'high' | 'critical'> = [
        'low',
        'medium',
        'high',
        'critical',
      ];

      for (const priority of priorities) {
        const dto: WorkItemResponseDto = {
          id: '123e4567-e89b-12d3-a456-426614174003',
          planId: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Test',
          status: 'ready',
          priority,
          body: 'Body',
          acceptanceCriteria: [],
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
        };

        const workItem = toWorkItem(dto);
        expect(workItem.priority).toBe(priority);
      }
    });
  });

  describe('toDependency', () => {
    it('transforms DTO to domain model', () => {
      const dto: DependencyResponseDto = {
        fromId: '123e4567-e89b-12d3-a456-426614174003',
        toId: '123e4567-e89b-12d3-a456-426614174004',
      };

      const dependency = toDependency(dto);

      expect(dependency.fromId).toBe('123e4567-e89b-12d3-a456-426614174003');
      expect(dependency.toId).toBe('123e4567-e89b-12d3-a456-426614174004');
    });
  });

  describe('toCreatePlanDto', () => {
    it('transforms domain model to create DTO', () => {
      const input = {
        title: 'New Plan',
        description: 'New Description',
      };

      const dto = toCreatePlanDto(input);

      expect(dto.title).toBe('New Plan');
      expect(dto.description).toBe('New Description');
    });

    it('handles optional description', () => {
      const input = {
        title: 'New Plan',
      };

      const dto = toCreatePlanDto(input);

      expect(dto.title).toBe('New Plan');
      expect(dto.description).toBeUndefined();
    });

    it('throws if title is missing', () => {
      expect(() => toCreatePlanDto({} as any)).toThrow(
        'Plan title is required',
      );
    });
  });

  describe('toUpdatePlanDto', () => {
    it('transforms partial domain model to update DTO', () => {
      const input = {
        title: 'Updated Title',
        description: 'Updated Description',
        status: PlanStatus.Completed,
      };

      const dto = toUpdatePlanDto(input);

      expect(dto.title).toBe('Updated Title');
      expect(dto.description).toBe('Updated Description');
      expect(dto.status).toBe('completed');
    });

    it('handles partial updates', () => {
      const input = {
        title: 'Updated Title',
      };

      const dto = toUpdatePlanDto(input);

      expect(dto.title).toBe('Updated Title');
      expect(dto.description).toBeUndefined();
      expect(dto.status).toBeUndefined();
    });

    it('handles empty update', () => {
      const dto = toUpdatePlanDto({});

      expect(Object.keys(dto)).toHaveLength(0);
    });
  });

  describe('toCreateWorkItemDto', () => {
    it('transforms domain model to create DTO', () => {
      const input = {
        title: 'New Work Item',
        body: 'Work item body',
        epicId: '123e4567-e89b-12d3-a456-426614174001',
        status: WorkItemStatus.Ready,
        priority: WorkItemPriority.High,
        acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
        metadata: { key: 'value' },
      };

      const dto = toCreateWorkItemDto(input);

      expect(dto.title).toBe('New Work Item');
      expect(dto.body).toBe('Work item body');
      expect(dto.epicId).toBe('123e4567-e89b-12d3-a456-426614174001');
      expect(dto.status).toBe('ready');
      expect(dto.priority).toBe('high');
      expect(dto.acceptanceCriteria).toEqual(['Criterion 1', 'Criterion 2']);
      expect(dto.metadata).toEqual({ key: 'value' });
    });

    it('throws if title is missing', () => {
      expect(() => toCreateWorkItemDto({ body: 'Body' } as any)).toThrow(
        'Work item title is required',
      );
    });

    it('throws if body is missing', () => {
      expect(() => toCreateWorkItemDto({ title: 'Title' } as any)).toThrow(
        'Work item body is required',
      );
    });
  });

  describe('batch transformation helpers', () => {
    it('transforms array of plan DTOs', () => {
      const dtos: PlanResponseDto[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          title: 'Plan 1',
          status: 'active',
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          title: 'Plan 2',
          status: 'completed',
          createdAt: '2026-02-09T12:00:00Z',
          updatedAt: '2026-02-09T12:00:00Z',
          version: 0,
        },
      ];

      const plans = toPlans(dtos);

      expect(plans).toHaveLength(2);
      expect(plans[0]?.title).toBe('Plan 1');
      expect(plans[1]?.title).toBe('Plan 2');
      expect(plans[0]?.createdAt).toBeInstanceOf(Date);
      expect(plans[1]?.createdAt).toBeInstanceOf(Date);
    });

    it('handles empty arrays', () => {
      expect(toPlans([])).toEqual([]);
      expect(toEpics([])).toEqual([]);
      expect(toWorkItems([])).toEqual([]);
      expect(toDependencies([])).toEqual([]);
    });
  });
});
