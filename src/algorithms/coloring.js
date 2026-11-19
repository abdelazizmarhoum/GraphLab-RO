/**
 * Exact graph coloring and exam-conflict scheduling.
 */

function buildConflictNeighbors(graph) {
  const neighbors = Object.fromEntries(
    graph.vertices.map((vertex) => [vertex, new Set()])
  );
  graph.edges.forEach(({ from, to }) => {
    if (!neighbors[from] || !neighbors[to]) return;
    if (from === to) {
      neighbors[from].add(to);
      return;
    }
    neighbors[from].add(to);
    neighbors[to].add(from);
  });
  return neighbors;
}

function classesFromColoring(vertices, coloring) {
  const classes = [];
  vertices.forEach((vertex) => {
    const color = coloring[vertex];
    if (color === undefined) return;
    if (!classes[color]) classes[color] = [];
    classes[color].push(vertex);
  });
  return classes.filter(Boolean);
}

export function colorGraph(graph, maxVertices = 12) {
  const { vertices } = graph;
  if (vertices.length > maxVertices) {
    return {
      ok: false,
      supported: false,
      coloring: {},
      chromaticNumber: null,
      classes: [],
      error: {
        code: 'GRAPH_TOO_LARGE',
        message: `La coloration exacte est limitée à ${maxVertices} sommets.`,
      },
    };
  }
  if (vertices.length === 0) {
    return {
      ok: true,
      supported: true,
      coloring: {},
      chromaticNumber: 0,
      classes: [],
    };
  }
  if (graph.edges.some((edge) => edge.from === edge.to)) {
    return {
      ok: false,
      supported: true,
      coloring: {},
      chromaticNumber: null,
      classes: [],
      error: {
        code: 'SELF_LOOP',
        message: 'Un graphe contenant une boucle ne peut pas être coloré proprement.',
      },
    };
  }

  const neighbors = buildConflictNeighbors(graph);
  const order = [...vertices].sort(
    (left, right) => neighbors[right].size - neighbors[left].size
  );
  let bestColoring = null;
  let bestCount = vertices.length + 1;
  const coloring = {};

  function canUseColor(vertex, color) {
    return [...neighbors[vertex]].every((neighbor) => coloring[neighbor] !== color);
  }

  function search(index, usedColors) {
    if (usedColors >= bestCount) return;
    if (index === order.length) {
      bestColoring = { ...coloring };
      bestCount = usedColors;
      return;
    }

    const vertex = order[index];
    for (let color = 0; color <= usedColors; color += 1) {
      if (!canUseColor(vertex, color)) continue;
      coloring[vertex] = color;
      search(index + 1, Math.max(usedColors, color + 1));
      delete coloring[vertex];
    }
  }

  search(0, 0);
  const classes = classesFromColoring(vertices, bestColoring);
  return {
    ok: true,
    supported: true,
    coloring: bestColoring,
    chromaticNumber: bestCount,
    classes,
  };
}

function normalizeExamName(value) {
  return String(value ?? '').trim();
}

function normalizeConflict(conflict) {
  if (Array.isArray(conflict)) {
    return {
      from: normalizeExamName(conflict[0]),
      to: normalizeExamName(conflict[1]),
    };
  }
  return {
    from: normalizeExamName(conflict?.from),
    to: normalizeExamName(conflict?.to),
  };
}

export function buildExamConflictGraph(exams, conflicts) {
  const vertices = [...new Set(exams.map(normalizeExamName).filter(Boolean))];
  const vertexSet = new Set(vertices);
  const edges = [];
  const seen = new Set();
  const errors = [];

  conflicts.forEach((rawConflict, index) => {
    const conflict = normalizeConflict(rawConflict);
    if (!conflict.from || !conflict.to
      || !vertexSet.has(conflict.from) || !vertexSet.has(conflict.to)) {
      errors.push(`Conflit ${index + 1} : examens inconnus ou incomplets.`);
      return;
    }
    if (conflict.from === conflict.to) {
      errors.push(`Conflit ${index + 1} : un examen ne peut pas être en conflit avec lui-même.`);
      return;
    }
    const key = [conflict.from, conflict.to].sort().join('\u0000');
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ from: conflict.from, to: conflict.to, weight: null });
  });

  return {
    graph: {
      directed: false,
      weighted: false,
      vertices,
      edges,
    },
    errors,
  };
}

export function scheduleExams(exams, conflicts, maxVertices = 12) {
  const normalizedExams = exams.map(normalizeExamName).filter(Boolean);
  const conflictGraph = buildExamConflictGraph(normalizedExams, conflicts);
  if (conflictGraph.errors.length > 0) {
    return {
      ok: false,
      graph: conflictGraph.graph,
      errors: conflictGraph.errors,
    };
  }

  const coloring = colorGraph(conflictGraph.graph, maxVertices);
  if (!coloring.ok) {
    return {
      ok: false,
      graph: conflictGraph.graph,
      errors: [coloring.error.message],
      coloring,
    };
  }

  return {
    ok: true,
    graph: conflictGraph.graph,
    coloring,
    periods: coloring.classes.map((periodExams, index) => ({
      period: index + 1,
      exams: periodExams,
    })),
  };
}

