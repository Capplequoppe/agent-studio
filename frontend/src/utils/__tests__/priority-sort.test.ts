import { describe, expect, it } from 'vitest';
import { WorkItemPriority } from '../../api/types';
import { sortByPriority, type UnblockedWorkItem } from '../priority-sort';

describe('priority-sort', () => {
  describe('sortByPriority', () => {
    it('should sort items by priority (critical first)', () => {
      const items: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Low Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Low,
          status: 'ready',
        },
        {
          id: '2',
          title: 'Critical Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Critical,
          status: 'ready',
        },
        {
          id: '3',
          title: 'High Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.High,
          status: 'ready',
        },
        {
          id: '4',
          title: 'Medium Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Medium,
          status: 'ready',
        },
      ];

      const sorted = sortByPriority(items);

      expect(sorted[0]?.priority).toBe(WorkItemPriority.Critical);
      expect(sorted[1]?.priority).toBe(WorkItemPriority.High);
      expect(sorted[2]?.priority).toBe(WorkItemPriority.Medium);
      expect(sorted[3]?.priority).toBe(WorkItemPriority.Low);
    });

    it('should not mutate original array', () => {
      const items: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Low Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Low,
          status: 'ready',
        },
        {
          id: '2',
          title: 'Critical Priority Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Critical,
          status: 'ready',
        },
      ];

      const originalOrder = items.map((item) => item.id);
      sortByPriority(items);

      expect(items.map((item) => item.id)).toEqual(originalOrder);
    });

    it('should handle empty array', () => {
      const items: UnblockedWorkItem[] = [];
      const sorted = sortByPriority(items);

      expect(sorted).toEqual([]);
    });

    it('should handle single item', () => {
      const items: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Single Task',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Medium,
          status: 'ready',
        },
      ];

      const sorted = sortByPriority(items);

      expect(sorted).toHaveLength(1);
      expect(sorted[0]?.id).toBe('1');
    });

    it('should handle items with same priority', () => {
      const items: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Task 1',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.High,
          status: 'ready',
        },
        {
          id: '2',
          title: 'Task 2',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.High,
          status: 'ready',
        },
      ];

      const sorted = sortByPriority(items);

      expect(sorted).toHaveLength(2);
      expect(sorted[0]?.priority).toBe(WorkItemPriority.High);
      expect(sorted[1]?.priority).toBe(WorkItemPriority.High);
    });

    it('should sort all priority levels correctly', () => {
      const items: UnblockedWorkItem[] = [
        {
          id: '1',
          title: 'Medium',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Medium,
          status: 'ready',
        },
        {
          id: '2',
          title: 'Low',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Low,
          status: 'ready',
        },
        {
          id: '3',
          title: 'Critical',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.Critical,
          status: 'ready',
        },
        {
          id: '4',
          title: 'High',
          planId: 'plan-1',
          planName: 'Plan 1',
          priority: WorkItemPriority.High,
          status: 'ready',
        },
      ];

      const sorted = sortByPriority(items);
      const priorities = sorted.map((item) => item.priority);

      expect(priorities).toEqual([
        WorkItemPriority.Critical,
        WorkItemPriority.High,
        WorkItemPriority.Medium,
        WorkItemPriority.Low,
      ]);
    });
  });
});
