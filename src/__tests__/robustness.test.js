import { validateGraph } from '../graph/validate';
import { analyzeGraph } from '../algorithms/properties';
import { dijkstra } from '../algorithms/dijkstra';
import { bellmanFord } from '../algorithms/bellmanFord';
import { colorGraph } from '../algorithms/coloring';

const emptyGraph = {
  directed: false,
  weighted: false,
  vertices: [],
  edges: [],
};

describe('Phase 8 — limites et entrées robustes', () => {
  test('un graphe vide est analysable sans exception', () => {
    expect(() => analyzeGraph(emptyGraph)).not.toThrow();
    expect(analyzeGraph(emptyGraph).order).toBe(0);
  });

  test('un sommet isolé reste valide et non connecté à un autre', () => {
    const graph = { ...emptyGraph, vertices: ['A', 'B'] };
    expect(analyzeGraph(graph).connected).toBe(false);
    expect(analyzeGraph(graph).degrees).toEqual({ A: 0, B: 0 });
  });

  test('une boucle est signalée par la validation et comptée deux fois', () => {
    const graph = {
      ...emptyGraph,
      vertices: ['A'],
      edges: [{ from: 'A', to: 'A', weight: null }],
    };
    const validation = validateGraph(graph);
    expect(validation.valid).toBe(true);
    expect(validation.warnings.some((warning) => warning.includes('boucle'))).toBe(true);
    expect(analyzeGraph(graph).degrees.A).toBe(2);
  });

  test('Dijkstra accepte un poids nul et rejette un sommet inexistant', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 0 }],
    };
    expect(dijkstra(graph, 'A', 'B').cost).toBe(0);
    expect(dijkstra(graph, 'A', 'Z').error.code).toBe('INVALID_ENDPOINT');
  });

  test('Bellman-Ford accepte un arc négatif sans circuit négatif', () => {
    const graph = {
      directed: true,
      weighted: true,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: 2 },
        { from: 'B', to: 'C', weight: -1 },
      ],
    };
    const result = bellmanFord(graph, 'A', 'C');
    expect(result.ok).toBe(true);
    expect(result.negativeCycle.detected).toBe(false);
    expect(result.cost).toBe(1);
  });

  test('les entrées structurées invalides sont rejetées avant calcul', () => {
    expect(validateGraph({
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: null }],
    }).valid).toBe(false);
    expect(dijkstra({
      directed: false,
      weighted: false,
      vertices: ['A'],
      edges: [],
    }, 'A', 'A').error.code).toBe('INVALID_GRAPH');
  });

  test('la coloration exacte refuse explicitement plus de douze sommets', () => {
    const result = colorGraph({
      ...emptyGraph,
      vertices: Array.from({ length: 13 }, (_, index) => String(index)),
    });
    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('GRAPH_TOO_LARGE');
  });

  test('un graphe non orienté n’est pas rejeté par Dijkstra', () => {
    const graph = {
      directed: false,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 2 }],
    };
    expect(dijkstra(graph, 'A', 'B').ok).toBe(true);
  });
});
