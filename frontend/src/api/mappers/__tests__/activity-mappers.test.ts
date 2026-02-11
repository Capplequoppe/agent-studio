import { describe, expect, it } from 'vitest';
import type { ActivityEventDto } from '../../schemas/plan-schemas';
import { WorkItemStatus } from '../../types/models';
import { toActivityEvent, toActivityEvents } from '../activity-mappers';

describe('Activity Mappers', () => {
  describe('toActivityEvent', () => {
    it('transforms valid DTO to ActivityEvent', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Implement login feature',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Q1 2024 Features',
        oldStatus: 'in_progress',
        newStatus: 'completed',
        timestamp: '2024-02-11T10:30:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(result.workItemId).toBe('123e4567-e89b-12d3-a456-426614174001');
      expect(result.workItemTitle).toBe('Implement login feature');
      expect(result.planId).toBe('123e4567-e89b-12d3-a456-426614174002');
      expect(result.planName).toBe('Q1 2024 Features');
      expect(result.oldStatus).toBe(WorkItemStatus.InProgress);
      expect(result.newStatus).toBe(WorkItemStatus.Completed);
      expect(result.timestamp).toBeInstanceOf(Date);
      expect(result.timestamp.toISOString()).toBe('2024-02-11T10:30:00.000Z');
    });

    it('transforms draft status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.Draft);
      expect(result.newStatus).toBe(WorkItemStatus.Ready);
    });

    it('transforms ready status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'ready',
        newStatus: 'in_progress',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.Ready);
      expect(result.newStatus).toBe(WorkItemStatus.InProgress);
    });

    it('transforms in_progress status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'in_progress',
        newStatus: 'blocked',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.InProgress);
      expect(result.newStatus).toBe(WorkItemStatus.Blocked);
    });

    it('transforms blocked status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'blocked',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.Blocked);
      expect(result.newStatus).toBe(WorkItemStatus.Ready);
    });

    it('transforms completed status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'in_progress',
        newStatus: 'completed',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.InProgress);
      expect(result.newStatus).toBe(WorkItemStatus.Completed);
    });

    it('transforms failed status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'in_progress',
        newStatus: 'failed',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.InProgress);
      expect(result.newStatus).toBe(WorkItemStatus.Failed);
    });

    it('transforms cancelled status correctly', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'ready',
        newStatus: 'cancelled',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.Ready);
      expect(result.newStatus).toBe(WorkItemStatus.Cancelled);
    });

    it('handles very long titles', () => {
      const longTitle = 'A'.repeat(200);
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: longTitle,
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.workItemTitle).toBe(longTitle);
      expect(result.workItemTitle.length).toBe(200);
    });

    it('handles special characters in titles and plan names', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle:
          'Fix bug: "login fails" with special chars & symbols <script>',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Q1-2024: Features & Fixes (Phase 1)',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:00:00.000Z',
      };

      const result = toActivityEvent(dto);

      expect(result.workItemTitle).toBe(
        'Fix bug: "login fails" with special chars & symbols <script>',
      );
      expect(result.planName).toBe('Q1-2024: Features & Fixes (Phase 1)');
    });

    it('handles future timestamps', () => {
      const futureDate = '2030-12-31T23:59:59.999Z';
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: futureDate,
      };

      const result = toActivityEvent(dto);

      expect(result.timestamp).toBeInstanceOf(Date);
      expect(result.timestamp.toISOString()).toBe(futureDate);
    });

    it('handles past timestamps', () => {
      const pastDate = '2020-01-01T00:00:00.000Z';
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: pastDate,
      };

      const result = toActivityEvent(dto);

      expect(result.timestamp).toBeInstanceOf(Date);
      expect(result.timestamp.toISOString()).toBe(pastDate);
    });

    it('preserves millisecond precision in timestamps', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:30:45.123Z',
      };

      const result = toActivityEvent(dto);

      expect(result.timestamp.getMilliseconds()).toBe(123);
      expect(result.timestamp.toISOString()).toBe('2024-02-11T10:30:45.123Z');
    });

    it('handles timezone correctly (UTC)', () => {
      const dto: ActivityEventDto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'draft',
        newStatus: 'ready',
        timestamp: '2024-02-11T10:00:00Z',
      };

      const result = toActivityEvent(dto);

      expect(result.timestamp.getUTCHours()).toBe(10);
      expect(result.timestamp.toISOString()).toBe('2024-02-11T10:00:00.000Z');
    });

    it('handles unknown status by defaulting to Draft', () => {
      const dto = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        workItemId: '123e4567-e89b-12d3-a456-426614174001',
        workItemTitle: 'Task',
        planId: '123e4567-e89b-12d3-a456-426614174002',
        planName: 'Plan',
        oldStatus: 'unknown_status',
        newStatus: 'invalid_status',
        timestamp: '2024-02-11T10:00:00.000Z',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any;

      const result = toActivityEvent(dto);

      expect(result.oldStatus).toBe(WorkItemStatus.Draft);
      expect(result.newStatus).toBe(WorkItemStatus.Draft);
    });
  });

  describe('toActivityEvents', () => {
    it('transforms array of multiple events', () => {
      const dtos: ActivityEventDto[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          workItemId: '123e4567-e89b-12d3-a456-426614174001',
          workItemTitle: 'Task 1',
          planId: '123e4567-e89b-12d3-a456-426614174002',
          planName: 'Plan A',
          oldStatus: 'draft',
          newStatus: 'ready',
          timestamp: '2024-02-11T10:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174003',
          workItemId: '123e4567-e89b-12d3-a456-426614174004',
          workItemTitle: 'Task 2',
          planId: '123e4567-e89b-12d3-a456-426614174005',
          planName: 'Plan B',
          oldStatus: 'in_progress',
          newStatus: 'completed',
          timestamp: '2024-02-11T11:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174006',
          workItemId: '123e4567-e89b-12d3-a456-426614174007',
          workItemTitle: 'Task 3',
          planId: '123e4567-e89b-12d3-a456-426614174008',
          planName: 'Plan C',
          oldStatus: 'blocked',
          newStatus: 'ready',
          timestamp: '2024-02-11T12:00:00.000Z',
        },
      ];

      const results = toActivityEvents(dtos);

      expect(results).toHaveLength(3);
      expect(results[0]?.workItemTitle).toBe('Task 1');
      expect(results[1]?.workItemTitle).toBe('Task 2');
      expect(results[2]?.workItemTitle).toBe('Task 3');
      expect(results[0]?.timestamp).toBeInstanceOf(Date);
      expect(results[1]?.timestamp).toBeInstanceOf(Date);
      expect(results[2]?.timestamp).toBeInstanceOf(Date);
    });

    it('preserves order of events', () => {
      const dtos: ActivityEventDto[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          workItemId: '123e4567-e89b-12d3-a456-426614174001',
          workItemTitle: 'First',
          planId: '123e4567-e89b-12d3-a456-426614174002',
          planName: 'Plan',
          oldStatus: 'draft',
          newStatus: 'ready',
          timestamp: '2024-02-11T10:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174003',
          workItemId: '123e4567-e89b-12d3-a456-426614174004',
          workItemTitle: 'Second',
          planId: '123e4567-e89b-12d3-a456-426614174005',
          planName: 'Plan',
          oldStatus: 'ready',
          newStatus: 'in_progress',
          timestamp: '2024-02-11T11:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174006',
          workItemId: '123e4567-e89b-12d3-a456-426614174007',
          workItemTitle: 'Third',
          planId: '123e4567-e89b-12d3-a456-426614174008',
          planName: 'Plan',
          oldStatus: 'in_progress',
          newStatus: 'completed',
          timestamp: '2024-02-11T12:00:00.000Z',
        },
      ];

      const results = toActivityEvents(dtos);

      expect(results[0]?.id).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(results[1]?.id).toBe('123e4567-e89b-12d3-a456-426614174003');
      expect(results[2]?.id).toBe('123e4567-e89b-12d3-a456-426614174006');
      expect(results[0]?.workItemTitle).toBe('First');
      expect(results[1]?.workItemTitle).toBe('Second');
      expect(results[2]?.workItemTitle).toBe('Third');
    });

    it('handles empty array', () => {
      const results = toActivityEvents([]);

      expect(results).toEqual([]);
      expect(results).toHaveLength(0);
    });

    it('handles single event array', () => {
      const dtos: ActivityEventDto[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          workItemId: '123e4567-e89b-12d3-a456-426614174001',
          workItemTitle: 'Single Task',
          planId: '123e4567-e89b-12d3-a456-426614174002',
          planName: 'Plan',
          oldStatus: 'draft',
          newStatus: 'ready',
          timestamp: '2024-02-11T10:00:00.000Z',
        },
      ];

      const results = toActivityEvents(dtos);

      expect(results).toHaveLength(1);
      expect(results[0]?.workItemTitle).toBe('Single Task');
      expect(results[0]?.oldStatus).toBe(WorkItemStatus.Draft);
      expect(results[0]?.newStatus).toBe(WorkItemStatus.Ready);
      expect(results[0]?.timestamp).toBeInstanceOf(Date);
    });

    it('handles mixed status transitions', () => {
      const dtos: ActivityEventDto[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          workItemId: '123e4567-e89b-12d3-a456-426614174001',
          workItemTitle: 'Task 1',
          planId: '123e4567-e89b-12d3-a456-426614174002',
          planName: 'Plan',
          oldStatus: 'draft',
          newStatus: 'ready',
          timestamp: '2024-02-11T10:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174003',
          workItemId: '123e4567-e89b-12d3-a456-426614174004',
          workItemTitle: 'Task 2',
          planId: '123e4567-e89b-12d3-a456-426614174005',
          planName: 'Plan',
          oldStatus: 'in_progress',
          newStatus: 'failed',
          timestamp: '2024-02-11T11:00:00.000Z',
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174006',
          workItemId: '123e4567-e89b-12d3-a456-426614174007',
          workItemTitle: 'Task 3',
          planId: '123e4567-e89b-12d3-a456-426614174008',
          planName: 'Plan',
          oldStatus: 'blocked',
          newStatus: 'cancelled',
          timestamp: '2024-02-11T12:00:00.000Z',
        },
      ];

      const results = toActivityEvents(dtos);

      expect(results[0]?.oldStatus).toBe(WorkItemStatus.Draft);
      expect(results[0]?.newStatus).toBe(WorkItemStatus.Ready);
      expect(results[1]?.oldStatus).toBe(WorkItemStatus.InProgress);
      expect(results[1]?.newStatus).toBe(WorkItemStatus.Failed);
      expect(results[2]?.oldStatus).toBe(WorkItemStatus.Blocked);
      expect(results[2]?.newStatus).toBe(WorkItemStatus.Cancelled);
    });
  });
});
