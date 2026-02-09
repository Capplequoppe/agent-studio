import { ValueObject } from '../../shared/value-object.base.js';
import type { WorkItemStatusType } from './work-item-status.js';

export interface DependencyGraphNode {
  readonly workItemId: string;
  readonly status: WorkItemStatusType;
  readonly isBlocked: boolean;
}

export interface DependencyGraphEdge {
  readonly fromId: string;
  readonly toId: string;
}

interface DependencyGraphProps {
  readonly nodes: readonly DependencyGraphNode[];
  readonly edges: readonly DependencyGraphEdge[];
}

export class DependencyGraph extends ValueObject<DependencyGraphProps> {
  private constructor(props: DependencyGraphProps) {
    super(props);
  }

  get nodes(): readonly DependencyGraphNode[] {
    return this.props.nodes;
  }

  get edges(): readonly DependencyGraphEdge[] {
    return this.props.edges;
  }

  /**
   * Creates a new DependencyGraph value object.
   * No validation is performed on edge references - the graph reflects the current state.
   */
  static create(
    nodes: readonly DependencyGraphNode[],
    edges: readonly DependencyGraphEdge[],
  ): DependencyGraph {
    return new DependencyGraph({
      nodes: [...nodes],
      edges: [...edges],
    });
  }

  /**
   * Returns the node with the given work item ID, or undefined if not found.
   */
  getNode(workItemId: string): DependencyGraphNode | undefined {
    return this.props.nodes.find((node) => node.workItemId === workItemId);
  }

  /**
   * Returns all direct blockers of the given work item.
   * A blocker is a work item that the given item depends on.
   * Returns empty array if the work item has no blockers or doesn't exist.
   */
  getDirectBlockers(workItemId: string): readonly DependencyGraphNode[] {
    // Find all edges where fromId matches the given workItemId
    // toId represents the blocker (the work item that must be completed first)
    const blockerIds = this.props.edges
      .filter((edge) => edge.fromId === workItemId)
      .map((edge) => edge.toId);

    return this.props.nodes.filter((node) =>
      blockerIds.includes(node.workItemId),
    );
  }

  /**
   * Returns all direct dependents of the given work item.
   * A dependent is a work item that depends on the given item.
   * Returns empty array if the work item has no dependents or doesn't exist.
   */
  getDirectDependents(workItemId: string): readonly DependencyGraphNode[] {
    // Find all edges where toId matches the given workItemId
    // fromId represents the dependent (the work item that is blocked by this one)
    const dependentIds = this.props.edges
      .filter((edge) => edge.toId === workItemId)
      .map((edge) => edge.fromId);

    return this.props.nodes.filter((node) =>
      dependentIds.includes(node.workItemId),
    );
  }

  /**
   * Checks if there is a path from one work item to another through dependencies.
   * Uses breadth-first search to detect reachability.
   * Returns false for self-paths (fromId === toId).
   */
  hasPath(fromId: string, toId: string): boolean {
    // No self-loops
    if (fromId === toId) {
      return false;
    }

    // BFS to find if there's a path from fromId to toId
    const visited = new Set<string>();
    const queue = [fromId];

    while (queue.length > 0) {
      const currentId = queue.shift();
      if (currentId === undefined) break;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      // Get all blockers of the current node (following dependency edges)
      const blockerIds = this.props.edges
        .filter((edge) => edge.fromId === currentId)
        .map((edge) => edge.toId);

      // If we found the target, there's a path
      if (blockerIds.includes(toId)) {
        return true;
      }

      // Add unvisited blockers to the queue
      for (const blockerId of blockerIds) {
        if (!visited.has(blockerId)) {
          queue.push(blockerId);
        }
      }
    }

    return false;
  }
}
