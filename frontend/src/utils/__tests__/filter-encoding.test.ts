/**
 * Tests for filter encoding utilities
 */

import { describe, expect, it } from 'vitest';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import {
  type WorkItemFilters,
  createEmptyFilters,
  decodeFilters,
  encodeFilters,
  isEmptyFilters,
} from '../filter-encoding';

describe('filter-encoding', () => {
  describe('encodeFilters', () => {
    it('should encode empty filters to empty URLSearchParams', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.toString()).toBe('');
    });

    it('should encode single status', () => {
      const filters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.get('status')).toBe('ready');
    });

    it('should encode multiple statuses as comma-separated', () => {
      const filters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.get('status')).toBe('ready,in_progress');
    });

    it('should encode single priority', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [WorkItemPriority.High],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.get('priority')).toBe('high');
    });

    it('should encode multiple priorities as comma-separated', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [WorkItemPriority.High, WorkItemPriority.Critical],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.get('priority')).toBe('high,critical');
    });

    it('should encode epic ID', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.get('epic')).toBe('123e4567-e89b-12d3-a456-426614174000');
    });

    it('should not encode "all" as epic ID', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: 'all',
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.has('epic')).toBe(false);
    });

    it('should encode blocked filter when true', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: true,
      };

      const params = encodeFilters(filters);

      expect(params.get('blocked')).toBe('true');
    });

    it('should not encode blocked filter when false', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(filters);

      expect(params.has('blocked')).toBe(false);
    });

    it('should encode all filters combined', () => {
      const filters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      };

      const params = encodeFilters(filters);

      expect(params.get('status')).toBe('ready,in_progress');
      expect(params.get('priority')).toBe('high');
      expect(params.get('epic')).toBe('123e4567-e89b-12d3-a456-426614174000');
      expect(params.get('blocked')).toBe('true');
    });
  });

  describe('decodeFilters', () => {
    it('should decode empty URLSearchParams to empty filters', () => {
      const params = new URLSearchParams();

      const filters = decodeFilters(params);

      expect(filters).toEqual({
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      });
    });

    it('should decode single status', () => {
      const params = new URLSearchParams('status=ready');

      const filters = decodeFilters(params);

      expect(filters.statuses).toEqual([WorkItemStatus.Ready]);
    });

    it('should decode multiple statuses from comma-separated', () => {
      const params = new URLSearchParams('status=ready,in_progress');

      const filters = decodeFilters(params);

      expect(filters.statuses).toEqual([
        WorkItemStatus.Ready,
        WorkItemStatus.InProgress,
      ]);
    });

    it('should filter out invalid statuses', () => {
      const params = new URLSearchParams('status=ready,invalid,in_progress');

      const filters = decodeFilters(params);

      expect(filters.statuses).toEqual([
        WorkItemStatus.Ready,
        WorkItemStatus.InProgress,
      ]);
    });

    it('should decode single priority', () => {
      const params = new URLSearchParams('priority=high');

      const filters = decodeFilters(params);

      expect(filters.priorities).toEqual([WorkItemPriority.High]);
    });

    it('should decode multiple priorities from comma-separated', () => {
      const params = new URLSearchParams('priority=high,critical');

      const filters = decodeFilters(params);

      expect(filters.priorities).toEqual([
        WorkItemPriority.High,
        WorkItemPriority.Critical,
      ]);
    });

    it('should filter out invalid priorities', () => {
      const params = new URLSearchParams('priority=high,invalid,low');

      const filters = decodeFilters(params);

      expect(filters.priorities).toEqual([
        WorkItemPriority.High,
        WorkItemPriority.Low,
      ]);
    });

    it('should decode valid epic ID', () => {
      const params = new URLSearchParams(
        'epic=123e4567-e89b-12d3-a456-426614174000',
      );

      const filters = decodeFilters(params);

      expect(filters.epicId).toBe('123e4567-e89b-12d3-a456-426614174000');
    });

    it('should reject invalid epic ID format', () => {
      const params = new URLSearchParams('epic=invalid-id');

      const filters = decodeFilters(params);

      expect(filters.epicId).toBeNull();
    });

    it('should reject "all" as epic ID', () => {
      const params = new URLSearchParams('epic=all');

      const filters = decodeFilters(params);

      expect(filters.epicId).toBeNull();
    });

    it('should decode blocked filter when true', () => {
      const params = new URLSearchParams('blocked=true');

      const filters = decodeFilters(params);

      expect(filters.showOnlyBlocked).toBe(true);
    });

    it('should decode blocked filter as false when value is not "true"', () => {
      const params = new URLSearchParams('blocked=false');

      const filters = decodeFilters(params);

      expect(filters.showOnlyBlocked).toBe(false);
    });

    it('should decode all filters combined', () => {
      const params = new URLSearchParams(
        'status=ready,in_progress&priority=high&epic=123e4567-e89b-12d3-a456-426614174000&blocked=true',
      );

      const filters = decodeFilters(params);

      expect(filters).toEqual({
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      });
    });

    it('should handle gracefully with partial invalid data', () => {
      const params = new URLSearchParams(
        'status=ready,invalid&priority=high,invalid&epic=invalid-id&blocked=maybe',
      );

      const filters = decodeFilters(params);

      expect(filters).toEqual({
        statuses: [WorkItemStatus.Ready],
        priorities: [WorkItemPriority.High],
        epicId: null,
        showOnlyBlocked: false,
      });
    });
  });

  describe('isEmptyFilters', () => {
    it('should return true for empty filters', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      expect(isEmptyFilters(filters)).toBe(true);
    });

    it('should return false when statuses are set', () => {
      const filters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      expect(isEmptyFilters(filters)).toBe(false);
    });

    it('should return false when priorities are set', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [WorkItemPriority.High],
        epicId: null,
        showOnlyBlocked: false,
      };

      expect(isEmptyFilters(filters)).toBe(false);
    });

    it('should return false when epic ID is set', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: false,
      };

      expect(isEmptyFilters(filters)).toBe(false);
    });

    it('should return false when showOnlyBlocked is true', () => {
      const filters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: true,
      };

      expect(isEmptyFilters(filters)).toBe(false);
    });

    it('should return false when any filter is set', () => {
      const filters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready],
        priorities: [WorkItemPriority.High],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      };

      expect(isEmptyFilters(filters)).toBe(false);
    });
  });

  describe('createEmptyFilters', () => {
    it('should create empty filters object', () => {
      const filters = createEmptyFilters();

      expect(filters).toEqual({
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      });
    });

    it('should create new object each time', () => {
      const filters1 = createEmptyFilters();
      const filters2 = createEmptyFilters();

      expect(filters1).not.toBe(filters2);
      expect(filters1).toEqual(filters2);
    });
  });

  describe('round-trip encoding and decoding', () => {
    it('should preserve filters through encode-decode cycle', () => {
      const original: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High, WorkItemPriority.Critical],
        epicId: '123e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      };

      const params = encodeFilters(original);
      const decoded = decodeFilters(params);

      expect(decoded).toEqual(original);
    });

    it('should preserve empty filters through encode-decode cycle', () => {
      const original: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(original);
      const decoded = decodeFilters(params);

      expect(decoded).toEqual(original);
    });

    it('should preserve partial filters through encode-decode cycle', () => {
      const original: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      const params = encodeFilters(original);
      const decoded = decodeFilters(params);

      expect(decoded).toEqual(original);
    });
  });
});
