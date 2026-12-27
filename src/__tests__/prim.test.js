import { prim } from '../algorithms/prim';
import { kruskal } from '../algorithms/kruskal';

describe('prim', () => {
  test('trouve le même poids total optimal que Kruskal', () => {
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

    const pRes = prim(graph, 'A');
    const kRes = kruskal(graph);
    expect(pRes.ok).toBe(true);
    expect(pRes.isConnected).toBe(true);
    expect(pRes.totalWeight).toBe(kRes.totalWeight);
    expect(pRes.mstEdges).toHaveLength(4);
  });

  test('gère un graphe non connexe (forêt couvrante)', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B', 'C', 'D'],
      edges: [
        { from: 'A', to: 'B', weight: 3 },
        { from: 'C', to: 'D', weight: 6 },
      ],
    };
    const res = prim(graph, 'A');
    expect(res.ok).toBe(true);
    expect(res.isConnected).toBe(false);
    expect(res.totalWeight).toBe(9);
  });

  test('rejette un graphe orienté ou non valué', () => {
    expect(
      prim({ directed: true, weighted: true, vertices: ['A', 'B'], edges: [{ from: 'A', to: 'B', weight: 1 }] }).error.code
    ).toBe('DIRECTED_GRAPH');
    expect(
      prim({ directed: false, weighted: false, vertices: ['A', 'B'], edges: [{ from: 'A', to: 'B', weight: null }] }).error.code
    ).toBe('UNWEIGHTED_GRAPH');
  });
});
