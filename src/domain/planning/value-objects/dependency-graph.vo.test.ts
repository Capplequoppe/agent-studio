import { describe, expect, it } from 'vitest';
import {
  DependencyGraph,
  type DependencyGraphEdge,
  type DependencyGraphNode,
} from './dependency-graph.vo.js';

describe('DependencyGraph', () => {
  describe('create', () => {
    it('should create a graph with valid nodes and edges', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];

      const graph = DependencyGraph.create(nodes, edges);

      expect(graph.nodes).toHaveLength(2);
      expect(graph.edges).toHaveLength(1);
      expect(graph.nodes[0]?.workItemId).toBe('A');
      expect(graph.nodes[1]?.workItemId).toBe('B');
    });

    it('should create an empty graph with no nodes and edges', () => {
      const graph = DependencyGraph.create([], []);

      expect(graph.nodes).toHaveLength(0);
      expect(graph.edges).toHaveLength(0);
    });

    it('should create a valid graph even with edges referencing non-existent nodes', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const invalidEdges: DependencyGraphEdge[] = [
        { fromId: 'B', toId: 'C' }, // Neither B nor C exist
      ];

      const graph = DependencyGraph.create(nodes, invalidEdges);

      expect(graph.nodes).toHaveLength(1);
      expect(graph.edges).toHaveLength(1);
    });

    it('should create immutable nodes and edges arrays', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const edges: DependencyGraphEdge[] = [];

      const graph = DependencyGraph.create(nodes, edges);

      // Modify the original arrays
      nodes.push({ workItemId: 'B', status: 'draft', isBlocked: false });
      edges.push({ fromId: 'B', toId: 'A' });

      // Graph should not be affected
      expect(graph.nodes).toHaveLength(1);
      expect(graph.edges).toHaveLength(0);
    });
  });

  describe('getNode', () => {
    it('should return the node with the given work item ID', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
        { workItemId: 'C', status: 'completed', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const nodeA = graph.getNode('A');

      expect(nodeA).toBeDefined();
      expect(nodeA?.workItemId).toBe('A');
      expect(nodeA?.status).toBe('ready');
      expect(nodeA?.isBlocked).toBe(false);
    });

    it('should return undefined for non-existent work item ID', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const node = graph.getNode('nonExistent');

      expect(node).toBeUndefined();
    });

    it('should return undefined for empty graph', () => {
      const graph = DependencyGraph.create([], []);

      const node = graph.getNode('A');

      expect(node).toBeUndefined();
    });
  });

  describe('getDirectBlockers', () => {
    it('should return direct blockers when B depends on A', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const blockers = graph.getDirectBlockers('B');

      expect(blockers).toHaveLength(1);
      expect(blockers[0]?.workItemId).toBe('A');
    });

    it('should return empty array for work item with no blockers', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const blockers = graph.getDirectBlockers('A');

      expect(blockers).toHaveLength(0);
    });

    it('should return empty array for non-existent work item', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const blockers = graph.getDirectBlockers('nonExistent');

      expect(blockers).toHaveLength(0);
    });

    it('should return multiple direct blockers', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'ready', isBlocked: false },
        { workItemId: 'C', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [
        { fromId: 'C', toId: 'A' },
        { fromId: 'C', toId: 'B' },
      ];
      const graph = DependencyGraph.create(nodes, edges);

      const blockers = graph.getDirectBlockers('C');

      expect(blockers).toHaveLength(2);
      expect(blockers.map((b) => b.workItemId).sort()).toEqual(['A', 'B']);
    });
  });

  describe('getDirectDependents', () => {
    it('should return direct dependents when B depends on A', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const dependents = graph.getDirectDependents('A');

      expect(dependents).toHaveLength(1);
      expect(dependents[0]?.workItemId).toBe('B');
    });

    it('should return empty array for work item with no dependents', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const dependents = graph.getDirectDependents('B');

      expect(dependents).toHaveLength(0);
    });

    it('should return empty array for non-existent work item', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const dependents = graph.getDirectDependents('nonExistent');

      expect(dependents).toHaveLength(0);
    });

    it('should return multiple direct dependents', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
        { workItemId: 'C', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [
        { fromId: 'B', toId: 'A' },
        { fromId: 'C', toId: 'A' },
      ];
      const graph = DependencyGraph.create(nodes, edges);

      const dependents = graph.getDirectDependents('A');

      expect(dependents).toHaveLength(2);
      expect(dependents.map((d) => d.workItemId).sort()).toEqual(['B', 'C']);
    });
  });

  describe('hasPath', () => {
    it('should return true when C depends on B depends on A (transitive path)', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'ready', isBlocked: false },
        { workItemId: 'C', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [
        { fromId: 'B', toId: 'A' },
        { fromId: 'C', toId: 'B' },
      ];
      const graph = DependencyGraph.create(nodes, edges);

      const hasPath = graph.hasPath('C', 'A');

      expect(hasPath).toBe(true);
    });

    it('should return false for disconnected nodes', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'D', status: 'ready', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const hasPath = graph.hasPath('A', 'D');

      expect(hasPath).toBe(false);
    });

    it('should return false for self-path (same node)', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const graph = DependencyGraph.create(nodes, []);

      const hasPath = graph.hasPath('A', 'A');

      expect(hasPath).toBe(false);
    });

    it('should return true for direct dependency', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const hasPath = graph.hasPath('B', 'A');

      expect(hasPath).toBe(true);
    });

    it('should return false when path goes in wrong direction', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const graph = DependencyGraph.create(nodes, edges);

      const hasPath = graph.hasPath('A', 'B');

      expect(hasPath).toBe(false);
    });

    it('should handle diamond dependency pattern', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'completed', isBlocked: false },
        { workItemId: 'B', status: 'completed', isBlocked: false },
        { workItemId: 'C', status: 'ready', isBlocked: false },
        { workItemId: 'D', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [
        { fromId: 'B', toId: 'A' },
        { fromId: 'C', toId: 'A' },
        { fromId: 'D', toId: 'B' },
        { fromId: 'D', toId: 'C' },
      ];
      const graph = DependencyGraph.create(nodes, edges);

      const hasPath = graph.hasPath('D', 'A');

      expect(hasPath).toBe(true);
    });

    it('should not get stuck in cycles during traversal', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'draft', isBlocked: true },
        { workItemId: 'B', status: 'draft', isBlocked: true },
        { workItemId: 'C', status: 'draft', isBlocked: true },
      ];
      // Create a cycle: A -> B -> C -> A
      const edges: DependencyGraphEdge[] = [
        { fromId: 'A', toId: 'B' },
        { fromId: 'B', toId: 'C' },
        { fromId: 'C', toId: 'A' },
      ];
      const graph = DependencyGraph.create(nodes, edges);

      // Should handle cycle without infinite loop
      const hasPath = graph.hasPath('A', 'B');

      expect(hasPath).toBe(true);
    });
  });

  describe('equality', () => {
    it('should consider two graphs with same nodes and edges as equal', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];

      const graph1 = DependencyGraph.create(nodes, edges);
      const graph2 = DependencyGraph.create(nodes, edges);

      expect(graph1.equals(graph2)).toBe(true);
    });

    it('should consider two graphs with different nodes as not equal', () => {
      const nodes1: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const nodes2: DependencyGraphNode[] = [
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];

      const graph1 = DependencyGraph.create(nodes1, []);
      const graph2 = DependencyGraph.create(nodes2, []);

      expect(graph1.equals(graph2)).toBe(false);
    });

    it('should consider two graphs with different edges as not equal', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
        { workItemId: 'B', status: 'draft', isBlocked: true },
      ];
      const edges1: DependencyGraphEdge[] = [{ fromId: 'B', toId: 'A' }];
      const edges2: DependencyGraphEdge[] = [];

      const graph1 = DependencyGraph.create(nodes, edges1);
      const graph2 = DependencyGraph.create(nodes, edges2);

      expect(graph1.equals(graph2)).toBe(false);
    });

    it('should return false when comparing with null', () => {
      const graph = DependencyGraph.create([], []);

      expect(graph.equals(null)).toBe(false);
    });

    it('should return false when comparing with undefined', () => {
      const graph = DependencyGraph.create([], []);

      expect(graph.equals(undefined)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return JSON string representation', () => {
      const nodes: DependencyGraphNode[] = [
        { workItemId: 'A', status: 'ready', isBlocked: false },
      ];
      const edges: DependencyGraphEdge[] = [];
      const graph = DependencyGraph.create(nodes, edges);

      const str = graph.toString();

      expect(str).toBeTruthy();
      expect(typeof str).toBe('string');
      expect(() => JSON.parse(str)).not.toThrow();
    });
  });
});
