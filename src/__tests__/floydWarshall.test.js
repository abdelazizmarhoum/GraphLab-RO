import { floydWarshall, reconstructFloydPath } from '../algorithms/floydWarshall';

describe('floydWarshall', () => {
  test('calcule les plus courts chemins entre toutes les paires et reconstruit le chemin', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B', 'C', 'D'],
      edges: [
        { from: 'A', to: 'B', weight: 3 },
        { from: 'A', to: 'D', weight: 7 },
        { from: 'B', to: 'C', weight: 2 },
        { from: 'C', to: 'D', weight: 1 },
      ],
    };

    const res = floydWarshall(graph);
    expect(res.ok).toBe(true);
    expect(res.hasNegativeCycle).toBe(false);
    expect(res.trace).toHaveLength(5); // D(0)..D(4)
    // A -> D optimal est A -> B -> C -> D = 6
    expect(res.matrix[0][3]).toBe(6);
    expect(reconstructFloydPath(res.next, res.vertices, 'A', 'D')).toEqual(['A', 'B', 'C', 'D']);
  });

  test('détecte un circuit négatif via la diagonale', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [
        { from: 'A', to: 'B', weight: 1 },
        { from: 'B', to: 'A', weight: -3 },
      ],
    };
    const res = floydWarshall(graph);
    expect(res.ok).toBe(true);
    expect(res.hasNegativeCycle).toBe(true);
    expect(res.negativeCycleVertices).toContain('A');
  });
});
