/**
 * __tests__/kruskal.test.js
 * Tests unitaires de l'algorithme de Kruskal (Arbre Couvrant de Poids Minimal).
 */

import { kruskal } from '../algorithms/kruskal';

describe('kruskal', () => {
  test('calcule l’arbre couvrant minimal et rejette les cycles', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C', 'D', 'E'],
      edges: [
        { from: 'A', to: 'B', weight: 4 },
        { from: 'A', to: 'C', weight: 2 },
        { from: 'B', to: 'C', weight: 1 },
        { from: 'B', to: 'D', weight: 5 },
        { from: 'C', to: 'D', weight: 8 },
        { from: 'C', to: 'E', weight: 10 },
        { from: 'D', to: 'E', weight: 2 },
      ],
    };

    const result = kruskal(graph);
    expect(result.ok).toBe(true);
    expect(result.isConnected).toBe(true);
    expect(result.componentsCount).toBe(1);
    expect(result.mstEdges).toHaveLength(4);
    expect(result.totalWeight).toBe(10); // 1 + 2 + 2 + 5
    expect(result.sum.total).toBe(10);

    // L'arête A-B (poids 4) doit être rejetée car A, B, C sont déjà reliés
    const rejectedAB = result.trace.find((t) => t.from === 'A' && t.to === 'B');
    expect(rejectedAB).toBeDefined();
    expect(rejectedAB.decision).toBe('rejected');
  });

  test('construit une forêt couvrante si le graphe n’est pas connexe', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C', 'D'],
      edges: [
        { from: 'A', to: 'B', weight: 3 },
        { from: 'C', to: 'D', weight: 7 },
      ],
    };

    const result = kruskal(graph);
    expect(result.ok).toBe(true);
    expect(result.isConnected).toBe(false);
    expect(result.componentsCount).toBe(2);
    expect(result.mstEdges).toHaveLength(2);
    expect(result.totalWeight).toBe(10);
  });

  test('accepte les poids négatifs', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: -3 },
        { from: 'B', to: 'C', weight: 2 },
        { from: 'A', to: 'C', weight: 5 },
      ],
    };

    const result = kruskal(graph);
    expect(result.ok).toBe(true);
    expect(result.totalWeight).toBe(-1);
    expect(result.mstEdges).toHaveLength(2);
  });

  test('rejette une boucle dans la trace', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [
        { from: 'A', to: 'A', weight: 1 },
        { from: 'A', to: 'B', weight: 4 },
      ],
    };

    const result = kruskal(graph);
    expect(result.ok).toBe(true);
    expect(result.totalWeight).toBe(4);
    expect(result.trace[0].decision).toBe('rejected');
  });

  test('rejette un graphe orienté', () => {
    const result = kruskal({
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 2 }],
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('DIRECTED_GRAPH');
  });

  test('rejette un graphe non valué', () => {
    const result = kruskal({
      directed: false,
      weighted: false,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: null }],
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('UNWEIGHTED_GRAPH');
  });

  test('rejette un graphe vide', () => {
    const result = kruskal({
      directed: false,
      weighted: true,
      vertices: [],
      edges: [],
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('EMPTY_GRAPH');
  });
});
