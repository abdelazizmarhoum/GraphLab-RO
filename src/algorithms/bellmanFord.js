/**
 * Bellman-Ford shortest-path algorithm with iteration and detection traces.
 */

function snapshot(vertices, distances, predecessors) {
  return {
    d: Object.fromEntries(vertices.map((vertex) => [
      vertex,
      Number.isFinite(distances[vertex]) ? distances[vertex] : null,
    ])),
    pred: Object.fromEntries(vertices.map((vertex) => [
      vertex,
      predecessors[vertex] ?? null,
    ])),
  };
}

function validateInput(graph, source, destination) {
  if (!graph.directed || !graph.weighted) {
    return {
      code: 'INVALID_GRAPH',
      message: 'Bellman-Ford exige un graphe orienté et valué.',
    };
  }
  if (!graph.vertices.includes(source) || !graph.vertices.includes(destination)) {
    return {
      code: 'INVALID_ENDPOINT',
      message: 'Le sommet source et le sommet destination doivent exister.',
    };
  }
  const missingWeight = graph.edges.find((edge) => typeof edge.weight !== 'number');
  if (missingWeight) {
    return {
      code: 'MISSING_WEIGHT',
      message: 'Chaque arc doit avoir un poids numérique.',
      edge: missingWeight,
    };
  }
  return null;
}

function reconstructPath(predecessors, source, destination) {
  const path = [];
  const visited = new Set();
  let current = destination;
  while (current !== null && current !== undefined) {
    if (visited.has(current)) return [];
    visited.add(current);
    path.unshift(current);
    if (current === source) return path;
    current = predecessors[current];
  }
  return [];
}

function findNegativeCycle(predecessors, updatedVertex, vertexCount) {
  if (!updatedVertex) return [];
  let current = updatedVertex;
  for (let index = 0; index < vertexCount; index += 1) {
    current = predecessors[current];
    if (!current) return [];
  }

  const cycle = [current];
  let next = predecessors[current];
  while (next && next !== current && cycle.length <= vertexCount + 1) {
    cycle.push(next);
    next = predecessors[next];
  }
  if (next !== current) return [];
  cycle.push(current);
  return cycle.reverse();
}

export function bellmanFord(graph, source, destination) {
  const validationError = validateInput(graph, source, destination);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'bellman_ford',
      source,
      destination,
      error: validationError,
      trace: [],
    };
  }

  const { vertices } = graph;
  const distances = Object.fromEntries(vertices.map((vertex) => [vertex, Infinity]));
  const predecessors = Object.fromEntries(vertices.map((vertex) => [vertex, null]));
  const trace = [];
  distances[source] = 0;

  for (let iteration = 1; iteration < vertices.length; iteration += 1) {
    const updates = [];
    graph.edges.forEach((edge) => {
      if (!Number.isFinite(distances[edge.from])) return;
      const candidate = distances[edge.from] + edge.weight;
      if (candidate < distances[edge.to]) {
        distances[edge.to] = candidate;
        predecessors[edge.to] = edge.from;
        updates.push(`d(${edge.to}) ← ${candidate} via ${edge.from} (poids ${edge.weight})`);
      }
    });

    const state = snapshot(vertices, distances, predecessors);
    trace.push({
      iteration,
      selected: null,
      d: state.d,
      pred: state.pred,
      updates,
      phase: 'relaxation',
    });
    if (updates.length === 0) break;
  }

  const detectionUpdates = [];
  let updatedVertex = null;
  graph.edges.forEach((edge) => {
    if (!Number.isFinite(distances[edge.from])) return;
    if (distances[edge.from] + edge.weight < distances[edge.to]) {
      updatedVertex = edge.to;
      detectionUpdates.push(
        `Circuit négatif accessible via ${edge.from} → ${edge.to}.`
      );
    }
  });

  const detectionState = snapshot(vertices, distances, predecessors);
  trace.push({
    iteration: vertices.length,
    selected: null,
    d: detectionState.d,
    pred: detectionState.pred,
    updates: detectionUpdates,
    phase: 'negative-cycle-detection',
  });

  const negativeCycleVertices = findNegativeCycle(
    predecessors,
    updatedVertex,
    vertices.length
  );
  const hasNegativeCycle = detectionUpdates.length > 0;
  const path = hasNegativeCycle
    ? []
    : reconstructPath(predecessors, source, destination);
  const cost = !hasNegativeCycle && Number.isFinite(distances[destination])
    ? distances[destination]
    : null;

  return {
    ok: true,
    algorithm: 'bellman_ford',
    source,
    destination,
    distances: snapshot(vertices, distances, predecessors).d,
    predecessors: snapshot(vertices, distances, predecessors).pred,
    trace,
    path,
    cost,
    reachable: path.length > 0,
    negativeCycle: {
      detected: hasNegativeCycle,
      vertices: negativeCycleVertices,
      reason: hasNegativeCycle
        ? 'Le coût est indéfini pour les chemins affectés par ce circuit négatif.'
        : null,
    },
  };
}

