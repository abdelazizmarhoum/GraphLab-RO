/**
 * __tests__/fordFulkerson.test.js
 * Tests unitaires pour Ford–Fulkerson (DFS) et Edmonds–Karp (BFS).
 */

import { fordFulkerson } from '../algorithms/fordFulkerson';

describe('fordFulkerson', () => {
  test('exemple du document Ford–Fulkerson.txt (flot max = 13, coupe min = 13)', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 'b', 't'],
      edges: [
        { from: 's', to: 'a', weight: 10 },
        { from: 's', to: 'b', weight: 10 },
        { from: 'a', to: 'b', weight: 2 },
        { from: 'a', to: 't', weight: 4 },
        { from: 'b', to: 't', weight: 9 },
      ],
    };

    const bfsRes = fordFulkerson(graph, 's', 't', { method: 'bfs' });
    const dfsRes = fordFulkerson(graph, 's', 't', { method: 'dfs' });

    expect(bfsRes.ok).toBe(true);
    expect(bfsRes.maxFlow).toBe(13);
    expect(bfsRes.minCut.cutCapacity).toBe(13);
    expect(bfsRes.minCut.S).toEqual(['s', 'a', 'b']);
    expect(bfsRes.minCut.T).toEqual(['t']);
    expect(bfsRes.conservation.valid).toBe(true);

    expect(dfsRes.ok).toBe(true);
    expect(dfsRes.maxFlow).toBe(13);
    expect(dfsRes.minCut.cutCapacity).toBe(13);
  });

  test('utilise un arc de retour (annulation) pour atteindre le flot maximal', () => {
    // DFS choisit d'abord s->a->b->t (Δ=1), puis doit utiliser le retour b->a sur s->b->a->t
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 'b', 't'],
      edges: [
        { from: 's', to: 'a', weight: 1 },
        { from: 'a', to: 'b', weight: 1 },
        { from: 'b', to: 't', weight: 1 },
        { from: 's', to: 'b', weight: 1 },
        { from: 'a', to: 't', weight: 1 },
      ],
    };

    const dfsRes = fordFulkerson(graph, 's', 't', { method: 'dfs' });
    expect(dfsRes.ok).toBe(true);
    expect(dfsRes.maxFlow).toBe(2);
    expect(dfsRes.minCut.cutCapacity).toBe(2);
    expect(dfsRes.conservation.valid).toBe(true);
    expect(dfsRes.trace.some((step) => step.usesBackwardEdge)).toBe(true);
  });

  test('gère correctement les arcs antiparallèles (u→v et v→u)', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 'b', 't'],
      edges: [
        { from: 's', to: 'a', weight: 5 },
        { from: 'a', to: 'b', weight: 3 },
        { from: 'b', to: 'a', weight: 2 },
        { from: 'b', to: 't', weight: 5 },
      ],
    };

    const res = fordFulkerson(graph, 's', 't');
    expect(res.ok).toBe(true);
    expect(res.maxFlow).toBe(3);
    expect(res.minCut.cutCapacity).toBe(3);
    expect(res.conservation.valid).toBe(true);
  });

  test('retourne un flot nul si le puits est inatteignable', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 't'],
      edges: [{ from: 's', to: 'a', weight: 5 }],
    };

    const res = fordFulkerson(graph, 's', 't');
    expect(res.ok).toBe(true);
    expect(res.maxFlow).toBe(0);
    expect(res.trace).toHaveLength(1); // Init seulement
  });

  test('respecte 0 ≤ f ≤ c à chaque étape de la trace', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['s', 'a', 'b', 'c', 't'],
      edges: [
        { from: 's', to: 'a', weight: 8 },
        { from: 's', to: 'b', weight: 6 },
        { from: 'a', to: 'b', weight: 3 },
        { from: 'a', to: 'c', weight: 5 },
        { from: 'b', to: 'c', weight: 4 },
        { from: 'b', to: 't', weight: 3 },
        { from: 'c', to: 't', weight: 9 },
      ],
    };

    const res = fordFulkerson(graph, 's', 't');
    expect(res.ok).toBe(true);
    expect(res.maxFlow).toBe(res.minCut.cutCapacity);
    expect(res.conservation.valid).toBe(true);
    res.trace.forEach((step) => {
      step.edgesSnapshot.forEach((e) => {
        expect(e.flow).toBeGreaterThanOrEqual(0);
        expect(e.flow).toBeLessThanOrEqual(e.capacity);
      });
    });
  });

  test('rejette un graphe non orienté, non valué, capacités négatives ou source = puits', () => {
    expect(
      fordFulkerson(
        { directed: false, weighted: true, vertices: ['s', 't'], edges: [{ from: 's', to: 't', weight: 5 }] },
        's',
        't'
      ).error.code
    ).toBe('UNDIRECTED_GRAPH');

    expect(
      fordFulkerson(
        { directed: true, weighted: false, vertices: ['s', 't'], edges: [{ from: 's', to: 't', weight: null }] },
        's',
        't'
      ).error.code
    ).toBe('UNWEIGHTED_GRAPH');

    expect(
      fordFulkerson(
        { directed: true, weighted: true, vertices: ['s', 't'], edges: [{ from: 's', to: 't', weight: -2 }] },
        's',
        't'
      ).error.code
    ).toBe('INVALID_CAPACITY');

    expect(
      fordFulkerson(
        { directed: true, weighted: true, vertices: ['s', 't'], edges: [{ from: 's', to: 't', weight: 4 }] },
        's',
        's'
      ).error.code
    ).toBe('SAME_ENDPOINT');
  });
});
