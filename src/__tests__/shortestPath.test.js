import { bellmanFord } from '../algorithms/bellmanFord';
import { dijkstra } from '../algorithms/dijkstra';

const dijkstraGraph = {
  directed: true,
  weighted: true,
  vertices: ['E', 'B', 'A', 'C', 'D', 'S'],
  edges: [
    { from: 'E', to: 'B', weight: 1 },
    { from: 'E', to: 'C', weight: 5 },
    { from: 'B', to: 'A', weight: 2 },
    { from: 'B', to: 'C', weight: 2 },
    { from: 'A', to: 'C', weight: 1 },
    { from: 'A', to: 'D', weight: 4 },
    { from: 'C', to: 'D', weight: 2 },
    { from: 'D', to: 'S', weight: 1 },
    { from: 'C', to: 'S', weight: 5 },
  ],
};

describe('dijkstra', () => {
  test('returns the shortest path and an iteration trace', () => {
    const result = dijkstra(dijkstraGraph, 'E', 'S');

    expect(result.ok).toBe(true);
    expect(result.path).toEqual(['E', 'B', 'C', 'D', 'S']);
    expect(result.cost).toBe(6);
    expect(result.trace.length).toBeGreaterThan(0);
    expect(result.trace[0]).toMatchObject({
      iteration: 0,
      label: 'Init',
      fixedVertices: ['E'],
    });
    expect(result.trace[1].selected).toBe('B');
    expect(result.trace[1].calculations.length).toBeGreaterThan(0);
    expect(result.trace[1].calculations[0]).toContain('d(');
    expect(result.trace.every((step, index) => (
      index === 0 || Array.isArray(step.fixedVertices)
    ))).toBe(true);
    expect(result.trace.at(-1).fixedVertices).toEqual(expect.arrayContaining(['S']));
    expect(result.sum.formula).toBe('d(E,B) + d(B,C) + d(C,D) + d(D,S)');
  });

  test('rejects negative weights with Bellman-Ford guidance', () => {
    const result = dijkstra({
      ...dijkstraGraph,
      edges: [{ from: 'E', to: 'B', weight: -1 }],
    }, 'E', 'S');

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('NEGATIVE_WEIGHT');
  });

  test('supports undirected weighted graphs and traverses reverse edges', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: 2 },
        { from: 'B', to: 'C', weight: 3 },
      ],
    };

    const forward = dijkstra(graph, 'A', 'C');
    const reverse = dijkstra(graph, 'C', 'A');

    expect(forward.ok).toBe(true);
    expect(forward.path).toEqual(['A', 'B', 'C']);
    expect(forward.cost).toBe(5);
    expect(reverse.ok).toBe(true);
    expect(reverse.path).toEqual(['C', 'B', 'A']);
    expect(reverse.cost).toBe(5);
  });

  test('accepts zero-weight edges in an undirected graph', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 0 }],
    };

    const result = dijkstra(graph, 'A', 'B');
    expect(result.ok).toBe(true);
    expect(result.path).toEqual(['A', 'B']);
    expect(result.cost).toBe(0);
  });

  test('rejects non-valued graphs', () => {
    const result = dijkstra({
      directed: false,
      weighted: false,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: null }],
    }, 'A', 'B');

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('INVALID_GRAPH');
  });
});

describe('bellmanFord', () => {
  test('handles negative edges and returns the expected path', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['E', 'B', 'C', 'S'],
      edges: [
        { from: 'E', to: 'B', weight: 2 },
        { from: 'B', to: 'C', weight: -2 },
        { from: 'C', to: 'S', weight: 3 },
        { from: 'E', to: 'S', weight: 8 },
      ],
    };

    const result = bellmanFord(graph, 'E', 'S');
    expect(result.ok).toBe(true);
    expect(result.path).toEqual(['E', 'B', 'C', 'S']);
    expect(result.cost).toBe(3);
    expect(result.trace.at(-1).phase).toBe('negative-cycle-detection');
    expect(result.negativeCycle.detected).toBe(false);
  });

  test('detects an accessible negative cycle', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: 1 },
        { from: 'B', to: 'C', weight: -2 },
        { from: 'C', to: 'B', weight: -2 },
      ],
    };

    const result = bellmanFord(graph, 'A', 'C');
    expect(result.ok).toBe(true);
    expect(result.negativeCycle.detected).toBe(true);
    expect(result.negativeCycle.vertices.length).toBeGreaterThan(0);
    expect(result.cost).toBeNull();
  });

  test('supports undirected weighted graphs', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: 2 },
        { from: 'B', to: 'C', weight: -1 },
      ],
    };

    const result = bellmanFord(graph, 'A', 'C');
    expect(result.ok).toBe(true);
    expect(result.trace[0].label).toBe('Init');
    expect(result.trace.some((step) => step.phase === 'relaxation')).toBe(true);
  });

  test('detects a negative cycle in an undirected graph', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: -2 }],
    };

    const result = bellmanFord(graph, 'A', 'B');
    expect(result.negativeCycle.detected).toBe(true);
    expect(result.cost).toBeNull();
  });
});

