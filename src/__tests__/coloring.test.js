import {
  buildExamConflictGraph,
  colorGraph,
  scheduleExams,
} from '../algorithms/coloring';

describe('colorGraph', () => {
  test('colors K4 with four colors', () => {
    const vertices = ['A', 'B', 'C', 'D'];
    const edges = [];
    vertices.forEach((from, index) => {
      vertices.slice(index + 1).forEach((to) => {
        edges.push({ from, to, weight: null });
      });
    });

    const result = colorGraph({
      directed: false,
      weighted: false,
      vertices,
      edges,
    });

    expect(result.ok).toBe(true);
    expect(result.chromaticNumber).toBe(4);
    expect(result.classes).toHaveLength(4);
  });

  test('returns an explicit limit error above twelve vertices', () => {
    const result = colorGraph({
      directed: false,
      weighted: false,
      vertices: Array.from({ length: 13 }, (_, index) => String(index)),
      edges: [],
    });

    expect(result.ok).toBe(false);
    expect(result.error.code).toBe('GRAPH_TOO_LARGE');
  });
});

describe('exam scheduling', () => {
  test('builds a three-period schedule from conflicts', () => {
    const result = scheduleExams(
      ['C', 'G', 'I', 'M', 'D'],
      [
        ['C', 'I'],
        ['C', 'M'],
        ['C', 'G'],
        ['G', 'I'],
        ['G', 'M'],
        ['I', 'D'],
        ['M', 'D'],
      ]
    );

    expect(result.ok).toBe(true);
    expect(result.coloring.chromaticNumber).toBe(3);
    expect(result.periods).toHaveLength(3);
  });

  test('rejects conflicts that reference an unknown exam', () => {
    const result = buildExamConflictGraph(['A', 'B'], [['A', 'C']]);
    expect(result.errors).toHaveLength(1);
    expect(result.graph.edges).toHaveLength(0);
  });
});

