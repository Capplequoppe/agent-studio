import { describe, expect, it } from 'vitest';
import { WorkItemStatus } from '../api/types';
import {
  getNextStatus,
  getPreviousStatus,
  isValidTransition,
  STATUS_LABELS,
} from './status-transitions';

describe('status-transitions', () => {
  describe('getNextStatus', () => {
    it('returns Ready for Draft', () => {
      expect(getNextStatus(WorkItemStatus.Draft)).toBe(WorkItemStatus.Ready);
    });

    it('returns InProgress for Ready', () => {
      expect(getNextStatus(WorkItemStatus.Ready)).toBe(
        WorkItemStatus.InProgress,
      );
    });

    it('returns Completed for InProgress', () => {
      expect(getNextStatus(WorkItemStatus.InProgress)).toBe(
        WorkItemStatus.Completed,
      );
    });

    it('returns null for Completed (terminal state)', () => {
      expect(getNextStatus(WorkItemStatus.Completed)).toBeNull();
    });

    it('returns Ready for Failed (recovery path)', () => {
      expect(getNextStatus(WorkItemStatus.Failed)).toBe(WorkItemStatus.Ready);
    });

    it('returns Ready for Blocked (recovery path)', () => {
      expect(getNextStatus(WorkItemStatus.Blocked)).toBe(WorkItemStatus.Ready);
    });

    it('returns null for Cancelled (terminal state)', () => {
      expect(getNextStatus(WorkItemStatus.Cancelled)).toBeNull();
    });
  });

  describe('getPreviousStatus', () => {
    it('returns null for Draft (no previous)', () => {
      expect(getPreviousStatus(WorkItemStatus.Draft)).toBeNull();
    });

    it('returns Draft for Ready', () => {
      expect(getPreviousStatus(WorkItemStatus.Ready)).toBe(
        WorkItemStatus.Draft,
      );
    });

    it('returns Ready for InProgress', () => {
      expect(getPreviousStatus(WorkItemStatus.InProgress)).toBe(
        WorkItemStatus.Ready,
      );
    });

    it('returns Ready for Completed (reopen path)', () => {
      expect(getPreviousStatus(WorkItemStatus.Completed)).toBe(
        WorkItemStatus.Ready,
      );
    });

    it('returns Ready for Failed', () => {
      expect(getPreviousStatus(WorkItemStatus.Failed)).toBe(
        WorkItemStatus.Ready,
      );
    });

    it('returns Ready for Blocked', () => {
      expect(getPreviousStatus(WorkItemStatus.Blocked)).toBe(
        WorkItemStatus.Ready,
      );
    });

    it('returns Ready for Cancelled', () => {
      expect(getPreviousStatus(WorkItemStatus.Cancelled)).toBe(
        WorkItemStatus.Ready,
      );
    });
  });

  describe('isValidTransition', () => {
    it('returns false for same status (no-op)', () => {
      expect(
        isValidTransition(WorkItemStatus.Draft, WorkItemStatus.Draft),
      ).toBe(false);
      expect(
        isValidTransition(WorkItemStatus.Ready, WorkItemStatus.Ready),
      ).toBe(false);
    });

    it('returns true for forward transitions', () => {
      expect(
        isValidTransition(WorkItemStatus.Draft, WorkItemStatus.Ready),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.Ready, WorkItemStatus.InProgress),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.InProgress, WorkItemStatus.Completed),
      ).toBe(true);
    });

    it('returns true for backward transitions', () => {
      expect(
        isValidTransition(WorkItemStatus.Ready, WorkItemStatus.Draft),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.InProgress, WorkItemStatus.Ready),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.Completed, WorkItemStatus.Ready),
      ).toBe(true);
    });

    it('returns true for recovery paths', () => {
      expect(
        isValidTransition(WorkItemStatus.Failed, WorkItemStatus.Ready),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.Blocked, WorkItemStatus.Ready),
      ).toBe(true);
      expect(
        isValidTransition(WorkItemStatus.Cancelled, WorkItemStatus.Ready),
      ).toBe(true);
    });

    it('returns false for invalid transitions (skipping states)', () => {
      expect(
        isValidTransition(WorkItemStatus.Draft, WorkItemStatus.InProgress),
      ).toBe(false);
      expect(
        isValidTransition(WorkItemStatus.Draft, WorkItemStatus.Completed),
      ).toBe(false);
      expect(
        isValidTransition(WorkItemStatus.Ready, WorkItemStatus.Completed),
      ).toBe(false);
    });

    it('returns false for transitions from terminal states', () => {
      expect(
        isValidTransition(WorkItemStatus.Completed, WorkItemStatus.InProgress),
      ).toBe(false);
      expect(
        isValidTransition(WorkItemStatus.Completed, WorkItemStatus.Draft),
      ).toBe(false);
    });
  });

  describe('STATUS_LABELS', () => {
    it('has labels for all statuses', () => {
      expect(STATUS_LABELS[WorkItemStatus.Draft]).toBe('Draft');
      expect(STATUS_LABELS[WorkItemStatus.Ready]).toBe('Ready');
      expect(STATUS_LABELS[WorkItemStatus.InProgress]).toBe('In Progress');
      expect(STATUS_LABELS[WorkItemStatus.Completed]).toBe('Completed');
      expect(STATUS_LABELS[WorkItemStatus.Failed]).toBe('Failed');
      expect(STATUS_LABELS[WorkItemStatus.Blocked]).toBe('Blocked');
      expect(STATUS_LABELS[WorkItemStatus.Cancelled]).toBe('Cancelled');
    });

    it('has exactly 7 labels', () => {
      expect(Object.keys(STATUS_LABELS)).toHaveLength(7);
    });
  });
});
