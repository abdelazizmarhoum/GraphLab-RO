/**
 * Dijkstra shortest-path algorithm with an educational iteration trace.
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
  if (!graph.weighted) {
    return {
      code: 'INVALID_GRAPH',
      message: 'Dijkstra exige un graphe valué.',
    };
  }
  if (!graph.vertices.includes(source) || !graph.vertices.includes(destination)) {
    return {
      code: 'INVALID_ENDPOINT',
      message: 'Le sommet source et le sommet destination doivent exister.',
    };
  }
  const negativeEdge = graph.edges.find((edge) => edge.weight < 0);
  if (negativeEdge) {
    return {
      code: 'NEGATIVE_WEIGHT',
      message: 'Dijkstra exige des poids non négatifs (Ch.2 p.29) — utilisez Bellman-Ford.',
      edge: negativeEdge,
    };
  }
  const missingWeight = graph.edges.find(
    (edge) => typeof edge.weight !== 'number' || !Number.isFinite(edge.weight)
  );
  if (missingWeight) {
    return {
      code: 'MISSING_WEIGHT',
      message: 'Chaque arc doit avoir un poids numérique.',
      edge: missingWeight,
    };
  }
  return null;
}

function outgoingEdges(graph, vertex) {
  return graph.edges
    .filter((edge) => (
      edge.from === vertex
      || (!graph.directed && edge.to === vertex)
    ))
    .map((edge) => ({
      from: edge.from,
      to: edge.from === vertex ? edge.to : edge.from,
      weight: edge.weight,
    }));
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

export function dijkstra(graph, source, destination) {
  const validationError = validateInput(graph, source, destination);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'dijkstra',
      source,
      destination,
      error: validationError,
      trace: [],
    };
  }

  const { vertices } = graph;
  const distances = Object.fromEntries(vertices.map((vertex) => [vertex, Infinity]));
  const predecessors = Object.fromEntries(vertices.map((vertex) => [vertex, null]));
  const visited = new Set();
  const trace = [];
  distances[source] = 0;

  for (let iteration = 1; iteration <= vertices.length; iteration += 1) {
    let selected = null;
    let bestDistance = Infinity;
    vertices.forEach((vertex) => {
      if (!visited.has(vertex) && distances[vertex] < bestDistance) {
        selected = vertex;
        bestDistance = distances[vertex];
      }
    });

    if (selected === null) break;
    visited.add(selected);
    const updates = [];

    outgoingEdges(graph, selected)
      .forEach((edge) => {
        if (visited.has(edge.to)) return;
        const candidate = distances[selected] + edge.weight;
        if (candidate < distances[edge.to]) {
          distances[edge.to] = candidate;
          predecessors[edge.to] = selected;
          updates.push(`d(${edge.to}) ← ${candidate} via ${selected}`);
        }
      });

    const state = snapshot(vertices, distances, predecessors);
    trace.push({
      iteration,
      selected,
      d: state.d,
      pred: state.pred,
      updates,
    });
  }

  const path = reconstructPath(predecessors, source, destination);
  const cost = Number.isFinite(distances[destination]) ? distances[destination] : null;
  return {
    ok: true,
    algorithm: 'dijkstra',
    source,
    destination,
    distances: snapshot(vertices, distances, predecessors).d,
    predecessors: snapshot(vertices, distances, predecessors).pred,
    trace,
    path,
    cost,
    reachable: path.length > 0,
  };
}

