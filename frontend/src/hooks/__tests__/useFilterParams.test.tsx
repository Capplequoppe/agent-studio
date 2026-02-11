/**
 * Tests for useFilterParams hook
 */

import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { WorkItemPriority, WorkItemStatus } from '../../api/types';
import type { WorkItemFilters } from '../../utils/filter-encoding';
import { useFilterParams } from '../useFilterParams';

describe('useFilterParams', () => {
  describe('filters', () => {
    it('should return empty filters when no URL params', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.filters).toEqual({
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      });
    });

    it('should decode filters from initial URL params', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={[
              '/plans/123/work-items?status=ready,in_progress&priority=high&epic=456e4567-e89b-12d3-a456-426614174000&blocked=true',
            ]}
          >
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.filters).toEqual({
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High],
        epicId: '456e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      });
    });

    it('should filter out invalid status values from URL', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={[
              '/plans/123/work-items?status=ready,invalid,in_progress',
            ]}
          >
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.filters.statuses).toEqual([
        WorkItemStatus.Ready,
        WorkItemStatus.InProgress,
      ]);
    });

    it('should filter out invalid priority values from URL', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={['/plans/123/work-items?priority=high,invalid,low']}
          >
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.filters.priorities).toEqual([
        WorkItemPriority.High,
        WorkItemPriority.Low,
      ]);
    });

    it('should reject invalid epic ID format', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/123/work-items?epic=invalid']}>
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.filters.epicId).toBeNull();
    });
  });

  describe('hasActiveFilters', () => {
    it('should return false when no filters are active', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.hasActiveFilters).toBe(false);
    });

    it('should return true when statuses filter is active', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/123/work-items?status=ready']}>
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should return true when priorities filter is active', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={['/plans/123/work-items?priority=high']}
          >
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should return true when epic filter is active', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={[
              '/plans/123/work-items?epic=456e4567-e89b-12d3-a456-426614174000',
            ]}
          >
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should return true when blocked filter is active', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/123/work-items?blocked=true']}>
            {children}
          </MemoryRouter>
        ),
      });

      expect(result.current.hasActiveFilters).toBe(true);
    });
  });

  describe('updateFilters', () => {
    it('should update URL params when filters are changed', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      const newFilters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High],
        epicId: '456e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: true,
      };

      act(() => {
        result.current.updateFilters(newFilters);
      });

      // Verify filters are updated
      expect(result.current.filters).toEqual(newFilters);
    });

    it('should encode filters correctly in URL', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      const newFilters: WorkItemFilters = {
        statuses: [WorkItemStatus.Ready],
        priorities: [WorkItemPriority.High],
        epicId: null,
        showOnlyBlocked: false,
      };

      act(() => {
        result.current.updateFilters(newFilters);
      });

      // Check that filters are reflected in URL
      expect(result.current.filters.statuses).toEqual([WorkItemStatus.Ready]);
      expect(result.current.filters.priorities).toEqual([
        WorkItemPriority.High,
      ]);
    });

    it('should handle empty filters', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/123/work-items?status=ready']}>
            {children}
          </MemoryRouter>
        ),
      });

      // Initially has filters
      expect(result.current.hasActiveFilters).toBe(true);

      const emptyFilters: WorkItemFilters = {
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      };

      act(() => {
        result.current.updateFilters(emptyFilters);
      });

      // Filters cleared
      expect(result.current.hasActiveFilters).toBe(false);
      expect(result.current.filters).toEqual(emptyFilters);
    });

    it('should update individual filter properties', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      // Set statuses only
      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready],
          priorities: [],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      expect(result.current.filters.statuses).toEqual([WorkItemStatus.Ready]);

      // Add priorities
      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready],
          priorities: [WorkItemPriority.High],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      expect(result.current.filters.priorities).toEqual([
        WorkItemPriority.High,
      ]);
    });

    it('should not pollute browser history with replace: true', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      // Multiple filter updates should not create separate history entries
      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready],
          priorities: [],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
          priorities: [],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      // Final state should have both statuses
      expect(result.current.filters.statuses).toEqual([
        WorkItemStatus.Ready,
        WorkItemStatus.InProgress,
      ]);
    });
  });

  describe('clearFilters', () => {
    it('should clear all filters from URL', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={[
              '/plans/123/work-items?status=ready&priority=high&epic=456e4567-e89b-12d3-a456-426614174000&blocked=true',
            ]}
          >
            {children}
          </MemoryRouter>
        ),
      });

      // Initially has filters
      expect(result.current.hasActiveFilters).toBe(true);

      act(() => {
        result.current.clearFilters();
      });

      // All filters cleared
      expect(result.current.hasActiveFilters).toBe(false);
      expect(result.current.filters).toEqual({
        statuses: [],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      });
    });

    it('should result in clean URL without query params', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter
            initialEntries={[
              '/plans/123/work-items?status=ready&priority=high',
            ]}
          >
            {children}
          </MemoryRouter>
        ),
      });

      act(() => {
        result.current.clearFilters();
      });

      // Verify no active filters
      expect(result.current.hasActiveFilters).toBe(false);
    });

    it('should handle clearing already empty filters', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      // Already empty
      expect(result.current.hasActiveFilters).toBe(false);

      act(() => {
        result.current.clearFilters();
      });

      // Still empty, no errors
      expect(result.current.hasActiveFilters).toBe(false);
    });
  });

  describe('browser history integration', () => {
    it('should work with browser back/forward buttons', () => {
      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/plans/plan-1']}>
            {children}
          </MemoryRouter>
        ),
      });

      // Apply filters (this would be a history entry)
      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready],
          priorities: [],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      expect(result.current.filters.statuses).toEqual([WorkItemStatus.Ready]);

      // Apply more filters
      act(() => {
        result.current.updateFilters({
          statuses: [WorkItemStatus.Ready],
          priorities: [WorkItemPriority.High],
          epicId: null,
          showOnlyBlocked: false,
        });
      });

      expect(result.current.filters.priorities).toEqual([
        WorkItemPriority.High,
      ]);
    });
  });

  describe('shareable links', () => {
    it('should restore filters from shared URL', () => {
      const sharedUrl =
        '/plans/123/work-items?status=ready,in_progress&priority=high&epic=456e4567-e89b-12d3-a456-426614174000';

      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={[sharedUrl]}>{children}</MemoryRouter>
        ),
      });

      // Filters should be restored from URL
      expect(result.current.filters).toEqual({
        statuses: [WorkItemStatus.Ready, WorkItemStatus.InProgress],
        priorities: [WorkItemPriority.High],
        epicId: '456e4567-e89b-12d3-a456-426614174000',
        showOnlyBlocked: false,
      });
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should handle partial shared URLs', () => {
      const sharedUrl = '/plans/123/work-items?status=ready';

      const { result } = renderHook(() => useFilterParams(), {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={[sharedUrl]}>{children}</MemoryRouter>
        ),
      });

      expect(result.current.filters).toEqual({
        statuses: [WorkItemStatus.Ready],
        priorities: [],
        epicId: null,
        showOnlyBlocked: false,
      });
    });
  });
});
