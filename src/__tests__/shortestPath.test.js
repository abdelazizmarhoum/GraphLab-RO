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
      iteration: 1,
      selected: 'E',
    });
  });

  test('rejects negative weights with Bellman-Ford guidance', () => {
    const result = dijkstra({
      ...dijkstraGraph,
      edges: [{ from: 'E', to: 'B', weight: -1 }],
    }, 'E', 'S');

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('NEGATIVE_WEIGHT');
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
});

