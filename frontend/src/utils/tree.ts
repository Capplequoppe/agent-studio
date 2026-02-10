/**
 * Tree Utilities
 *
 * Utility functions for building and manipulating tree structures from flat lists.
 * Used by EpicHierarchy to convert flat epic list into nested tree.
 */

import type { Epic } from '../api/types';

export interface EpicNode {
  epic: Epic;
  children: EpicNode[];
  depth: number;
  parent: EpicNode | null;
  indexInParent: number;
}

/**
 * Build tree structure from flat epic list
 *
 * Converts flat list of epics into hierarchical tree structure.
 * Calculates depth for each node. Handles orphaned epics (parent doesn't exist).
 *
 * @param epics - Flat list of epics (may have parentEpicId references)
 * @returns Array of root epic nodes (epics without parent)
 */
export function buildEpicTree(epics: Epic[]): EpicNode[] {
  const epicMap = new Map<string, EpicNode>();
  const roots: EpicNode[] = [];

  // Create nodes
  for (const epic of epics) {
    epicMap.set(epic.id, {
      epic,
      children: [],
      depth: 0,
      parent: null,
      indexInParent: 0,
    });
  }

  // Build tree and calculate depth
  for (const epic of epics) {
    const node = epicMap.get(epic.id);
    if (!node) continue;

    if (epic.parentEpicId) {
      const parent = epicMap.get(epic.parentEpicId);
      if (parent) {
        node.depth = parent.depth + 1;
        node.parent = parent;
        node.indexInParent = parent.children.length;
        parent.children.push(node);
      } else {
        // Orphaned epic (parent doesn't exist) - treat as root
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  // Set indexInParent for root nodes
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i];
    if (root) {
      root.indexInParent = i;
    }
  }

  return roots;
}

/**
 * Check if setting new parent would create circular reference
 *
 * Walks up the parent chain from newParentId to detect cycles.
 * A cycle exists if we encounter epicId while walking up the chain.
 *
 * @param epicId - ID of epic being moved
 * @param newParentId - ID of proposed new parent
 * @param epics - All epics (to look up parent references)
 * @returns true if circular reference detected, false otherwise
 */
export function hasCircularReference(
  epicId: string,
  newParentId: string,
  epics: Epic[],
): boolean {
  let current = newParentId;
  const visited = new Set<string>();

  while (current) {
    if (current === epicId) {
      return true; // Circular reference detected
    }
    if (visited.has(current)) {
      return true; // Already checked (defensive - shouldn't happen in valid data)
    }
    visited.add(current);

    const parent = epics.find((e) => e.id === current);
    current = parent?.parentEpicId || '';
  }

  return false;
}

/**
 * Get depth of epic in tree (distance from root)
 *
 * @param epicId - ID of epic
 * @param epics - All epics
 * @returns Depth (0 for root, 1 for child of root, etc.)
 */
export function getEpicDepth(epicId: string, epics: Epic[]): number {
  const epic = epics.find((e) => e.id === epicId);
  if (!epic || !epic.parentEpicId) {
    return 0;
  }

  let depth = 0;
  let current = epic.parentEpicId;
  const visited = new Set<string>();

  while (current) {
    if (visited.has(current)) {
      // Circular reference detected - return current depth
      return depth;
    }
    visited.add(current);
    depth++;

    const parent = epics.find((e) => e.id === current);
    current = parent?.parentEpicId || '';
  }

  return depth;
}

/**
 * Get all descendant epic IDs (recursive)
 *
 * @param epicId - ID of root epic
 * @param epics - All epics
 * @returns Array of descendant IDs
 */
export function getDescendantIds(epicId: string, epics: Epic[]): string[] {
  const descendants: string[] = [];
  const children = epics.filter((e) => e.parentEpicId === epicId);

  for (const child of children) {
    descendants.push(child.id);
    descendants.push(...getDescendantIds(child.id, epics));
  }

  return descendants;
}

/**
 * Flatten tree back to epic list
 *
 * @param nodes - Tree nodes
 * @returns Flat list of epics
 */
export function flattenTree(nodes: EpicNode[]): Epic[] {
  const result: Epic[] = [];

  for (const node of nodes) {
    result.push(node.epic);
    result.push(...flattenTree(node.children));
  }

  return result;
}
