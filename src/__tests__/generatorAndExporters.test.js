import {
  generateCompleteGraph,
  generateCycleGraph,
  generateBipartiteGraph,
  generateRandomConnectedWeighted,
  generateRandomDag,
} from '../graph/generator';
import { topologicalSort, stronglyConnectedComponents } from '../algorithms/properties';
import { graphToEdgeList } from '../utils/exporters';
import { validateGraph } from '../graph/validate';

describe('graph generators, topological sort, SCC & exporters', () => {
  test('tous les générateurs produisent des graphes valides', () => {
    const samples = [
      generateCompleteGraph(5, false).graph,
      generateCycleGraph(6, false, false).graph,
      generateBipartiteGraph(3, 3).graph,
      generateRandomConnectedWeighted(6).graph,
      generateRandomDag(6, true).graph,
    ];
    samples.forEach((g) => {
      expect(validateGraph(g).valid).toBe(true);
    });
  });

  test('generateRandomDag est toujours un DAG (tri topologique valide)', () => {
    const { graph } = generateRandomDag(7, true);
    const topo = topologicalSort(graph);
    expect(topo.isDag).toBe(true);
    expect(topo.order).toHaveLength(7);
  });

  test('stronglyConnectedComponents identifie les composantes fortement connexes', () => {
    const graph = {
      directed: true,
      weighted: false,
      vertices: ['A', 'B', 'C'],
      edges: [
        { from: 'A', to: 'B', weight: null },
        { from: 'B', to: 'A', weight: null },
        { from: 'B', to: 'C', weight: null },
      ],
    };
    const sccs = stronglyConnectedComponents(graph);
    expect(sccs).toHaveLength(2);
    expect(sccs.some((c) => c.length === 2)).toBe(true);
  });

  test('graphToEdgeList exporte correctement les arcs valués', () => {
    const text = graphToEdgeList({
      directed: true,
      weighted: true,
      vertices: ['A', 'B'],
      edges: [{ from: 'A', to: 'B', weight: 5 }],
    });
    expect(text).toBe('A->B:5');
  });
});
