import {
  analyzeGraph,
  buildAdjacencyMatrix,
  buildWeightMatrix,
  calculateDegrees,
  classifyEulerian,
  classifyHamiltonian,
  findCycle,
  findPath,
  isCompleteGraph,
  isConnectedGraph,
  isSimpleGraph,
} from '../algorithms/properties';

describe('graph properties', () => {
  test('calculates undirected degrees and loops correctly', () => {
    const graph = {
      directed: false,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'C', weight: null },
        { from: 'C', to: 'C', weight: null },
      ],
    };

    expect(calculateDegrees(graph)).toEqual({ A: 1, B: 2, C: 3 });
  });

  test('detects simplicity, connectivity and completeness', () => {
    const graph = {
      directed: false,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'C', weight: null },
        { from: 'A', to: 'C', weight: null },
      ],
    };

    expect(isSimpleGraph(graph)).toBe(true);
    expect(isConnectedGraph(graph)).toBe(true);
    expect(isCompleteGraph(graph)).toBe(true);
  });

  test('detects a path and an undirected cycle', () => {
    const graph = {
      directed: false,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'C', weight: null },
        { from: 'C', to: 'A', weight: null },
      ],
    };

    expect(findPath(graph, 'A', 'C')).toEqual(['A', 'C']);
    expect(findCycle(graph).length).toBeGreaterThan(0);
  });

  test('uses directed reachability and directed degree balance', () => {
    const graph = {
      directed: true,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'C', weight: null },
        { from: 'C', to: 'A', weight: null },
      ],
    };

    expect(isConnectedGraph(graph)).toBe(true);
    expect(classifyEulerian(graph).isEulerian).toBe(true);
  });

  test('generates a 0/1 weighted adjacency matrix without duplicating undirected edges', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 4 }],
    };

    expect(buildAdjacencyMatrix(graph)).toEqual({
      vertices: ['A', 'B'],
      matrix: [[0, 1], [1, 0]],
    });
  });

  test('generates separate directed adjacency and weight matrices', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 4 }],
    };

    expect(buildAdjacencyMatrix(graph).matrix).toEqual([[0, 1], [0, 0]]);
    expect(buildWeightMatrix(graph).matrix).toEqual([[null, 4], [null, null]]);
  });

  test('keeps a loop as one adjacency entry on the diagonal', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A'],
      edges: [{ from: 'A', to: 'A', weight: 12 }],
    };

    expect(buildAdjacencyMatrix(graph).matrix).toEqual([[1]]);
  });

  test('classifies Eulerian and Hamiltonian graphs', () => {
    const graph = {
      directed: false,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'C', weight: null },
        { from: 'C', to: 'A', weight: null },
      ],
    };

    expect(classifyEulerian(graph).type).toBe('eulerian');
    expect(classifyHamiltonian(graph).hasCycle).toBe(true);
  });

  test('analyzeGraph returns a serializable complete result', () => {
    const result = analyzeGraph({
      directed: false,
      weighted: false,
      vertices: ['A'],
      edges: [],
    });

    expect(result.order).toBe(1);
    expect(result.matrix.matrix).toEqual([[0]]);
    expect(JSON.stringify(result)).toBeTruthy();
  });
});

