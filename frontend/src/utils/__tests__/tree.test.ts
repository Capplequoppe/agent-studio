import { describe, expect, it } from 'vitest';
import type { Epic } from '../../api/types';
import {
  buildEpicTree,
  flattenTree,
  getDescendantIds,
  getEpicDepth,
  hasCircularReference,
} from '../tree';

describe('Tree Utilities', () => {
  const baseEpics: Epic[] = [
    {
      id: 'epic-1',
      planId: 'plan-1',
      title: 'Epic 1',
      order: 1,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    },
    {
      id: 'epic-2',
      planId: 'plan-1',
      title: 'Epic 2',
      order: 2,
      parentEpicId: 'epic-1',
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
    },
    {
      id: 'epic-3',
      planId: 'plan-1',
      title: 'Epic 3',
      order: 3,
      parentEpicId: 'epic-2',
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
    },
    {
      id: 'epic-4',
      planId: 'plan-1',
      title: 'Epic 4',
      order: 4,
      createdAt: new Date('2024-01-04'),
      updatedAt: new Date('2024-01-04'),
    },
  ];

  describe('buildEpicTree', () => {
    it('builds tree from flat epic list', () => {
      const tree = buildEpicTree(baseEpics);

      expect(tree).toHaveLength(2); // epic-1 and epic-4 are roots
      expect(tree[0]?.epic.id).toBe('epic-1');
      expect(tree[1]?.epic.id).toBe('epic-4');
    });

    it('sets correct depth for each node', () => {
      const tree = buildEpicTree(baseEpics);

      const root = tree[0];
      expect(root?.depth).toBe(0);
      expect(root?.children[0]?.depth).toBe(1);
      expect(root?.children[0]?.children[0]?.depth).toBe(2);
    });

    it('sets parent references correctly', () => {
      const tree = buildEpicTree(baseEpics);

      const root = tree[0];
      const child = root?.children[0];
      const grandchild = child?.children[0];

      expect(root?.parent).toBeNull();
      expect(child?.parent).toBe(root);
      expect(grandchild?.parent).toBe(child);
    });

    it('sets indexInParent correctly', () => {
      const tree = buildEpicTree(baseEpics);

      expect(tree[0]?.indexInParent).toBe(0);
      expect(tree[1]?.indexInParent).toBe(1);

      const child = tree[0]?.children[0];
      expect(child?.indexInParent).toBe(0);
    });

    it('handles orphaned epics (parent does not exist)', () => {
      const epicsWithOrphan: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          parentEpicId: 'non-existent',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const tree = buildEpicTree(epicsWithOrphan);

      expect(tree).toHaveLength(1);
      expect(tree[0]?.epic.id).toBe('epic-1');
      expect(tree[0]?.depth).toBe(0);
    });

    it('handles empty epic list', () => {
      const tree = buildEpicTree([]);

      expect(tree).toHaveLength(0);
    });

    it('handles multiple root epics', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-3',
          planId: 'plan-1',
          title: 'Epic 3',
          order: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const tree = buildEpicTree(epics);

      expect(tree).toHaveLength(3);
    });

    it('handles deep nesting (4+ levels)', () => {
      const deepEpics: Epic[] = [
        {
          id: '1',
          planId: 'p1',
          title: 'L1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          planId: 'p1',
          title: 'L2',
          order: 2,
          parentEpicId: '1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '3',
          planId: 'p1',
          title: 'L3',
          order: 3,
          parentEpicId: '2',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '4',
          planId: 'p1',
          title: 'L4',
          order: 4,
          parentEpicId: '3',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '5',
          planId: 'p1',
          title: 'L5',
          order: 5,
          parentEpicId: '4',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const tree = buildEpicTree(deepEpics);

      expect(tree).toHaveLength(1);
      expect(tree[0]?.depth).toBe(0);
      expect(tree[0]?.children[0]?.depth).toBe(1);
      expect(tree[0]?.children[0]?.children[0]?.depth).toBe(2);
      expect(tree[0]?.children[0]?.children[0]?.children[0]?.depth).toBe(3);
      expect(
        tree[0]?.children[0]?.children[0]?.children[0]?.children[0]?.depth,
      ).toBe(4);
    });
  });

  describe('hasCircularReference', () => {
    it('detects direct circular reference', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const result = hasCircularReference('epic-1', 'epic-1', epics);

      expect(result).toBe(true);
    });

    it('detects indirect circular reference (A -> B -> A)', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          parentEpicId: 'epic-2',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const result = hasCircularReference('epic-2', 'epic-1', epics);

      expect(result).toBe(true);
    });

    it('detects deep circular reference (A -> B -> C -> A)', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          parentEpicId: 'epic-2',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          parentEpicId: 'epic-3',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-3',
          planId: 'plan-1',
          title: 'Epic 3',
          order: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const result = hasCircularReference('epic-3', 'epic-1', epics);

      expect(result).toBe(true);
    });

    it('returns false for valid parent-child relationship', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          parentEpicId: 'epic-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const result = hasCircularReference('epic-2', 'epic-1', epics);

      expect(result).toBe(false);
    });

    it('returns false when new parent does not exist', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const result = hasCircularReference('epic-1', 'non-existent', epics);

      expect(result).toBe(false);
    });
  });

  describe('getEpicDepth', () => {
    it('returns 0 for root epic', () => {
      const depth = getEpicDepth('epic-1', baseEpics);

      expect(depth).toBe(0);
    });

    it('returns 1 for child of root', () => {
      const depth = getEpicDepth('epic-2', baseEpics);

      expect(depth).toBe(1);
    });

    it('returns 2 for grandchild of root', () => {
      const depth = getEpicDepth('epic-3', baseEpics);

      expect(depth).toBe(2);
    });

    it('returns 0 for epic without parent', () => {
      const depth = getEpicDepth('epic-4', baseEpics);

      expect(depth).toBe(0);
    });

    it('returns 0 for non-existent epic', () => {
      const depth = getEpicDepth('non-existent', baseEpics);

      expect(depth).toBe(0);
    });

    it('handles circular reference gracefully', () => {
      const circularEpics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          parentEpicId: 'epic-2',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          parentEpicId: 'epic-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const depth = getEpicDepth('epic-1', circularEpics);

      expect(depth).toBeGreaterThanOrEqual(0);
    });
  });

  describe('getDescendantIds', () => {
    it('returns all descendant IDs', () => {
      const descendants = getDescendantIds('epic-1', baseEpics);

      expect(descendants).toContain('epic-2');
      expect(descendants).toContain('epic-3');
      expect(descendants).toHaveLength(2);
    });

    it('returns empty array for leaf epic', () => {
      const descendants = getDescendantIds('epic-3', baseEpics);

      expect(descendants).toHaveLength(0);
    });

    it('returns empty array for non-existent epic', () => {
      const descendants = getDescendantIds('non-existent', baseEpics);

      expect(descendants).toHaveLength(0);
    });

    it('handles multiple children at same level', () => {
      const epics: Epic[] = [
        {
          id: 'epic-1',
          planId: 'plan-1',
          title: 'Epic 1',
          order: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-2',
          planId: 'plan-1',
          title: 'Epic 2',
          order: 2,
          parentEpicId: 'epic-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'epic-3',
          planId: 'plan-1',
          title: 'Epic 3',
          order: 3,
          parentEpicId: 'epic-1',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const descendants = getDescendantIds('epic-1', epics);

      expect(descendants).toContain('epic-2');
      expect(descendants).toContain('epic-3');
      expect(descendants).toHaveLength(2);
    });
  });

  describe('flattenTree', () => {
    it('flattens tree back to epic list', () => {
      const tree = buildEpicTree(baseEpics);
      const flattened = flattenTree(tree);

      expect(flattened).toHaveLength(4);
      expect(flattened.map((e) => e.id)).toContain('epic-1');
      expect(flattened.map((e) => e.id)).toContain('epic-2');
      expect(flattened.map((e) => e.id)).toContain('epic-3');
      expect(flattened.map((e) => e.id)).toContain('epic-4');
    });

    it('handles empty tree', () => {
      const flattened = flattenTree([]);

      expect(flattened).toHaveLength(0);
    });

    it('preserves epic data during flatten', () => {
      const tree = buildEpicTree(baseEpics);
      const flattened = flattenTree(tree);

      const epic1 = flattened.find((e) => e.id === 'epic-1');
      expect(epic1?.title).toBe('Epic 1');
      expect(epic1?.order).toBe(1);
    });
  });
});
