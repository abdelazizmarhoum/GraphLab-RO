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

function formatOldValue(value) {
  return Number.isFinite(value) ? String(value) : '∞';
}

function distanceSumFormula(graph, path) {
  if (path.length < 2) return null;
  const terms = [];
  let total = 0;

  for (let index = 0; index < path.length - 1; index += 1) {
    const from = path[index];
    const to = path[index + 1];
    const edgeWeights = graph.edges
      .filter((edge) => (
        (edge.from === from && edge.to === to)
        || (!graph.directed && edge.from === to && edge.to === from)
      ))
      .map((edge) => edge.weight);
    if (edgeWeights.length === 0) return null;
    const weight = Math.min(...edgeWeights);
    terms.push(`d(${from},${to})`);
    total += weight;
  }

  return {
    formula: terms.join(' + '),
    values: terms.map((_, index) => {
      const from = path[index];
      const to = path[index + 1];
      const edgeWeights = graph.edges
        .filter((edge) => (
          (edge.from === from && edge.to === to)
          || (!graph.directed && edge.from === to && edge.to === from)
        ))
        .map((edge) => edge.weight);
      return Math.min(...edgeWeights);
    }),
    total,
  };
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

  trace.push({
    iteration: 0,
    label: 'Init',
    selected: null,
    selectedCost: null,
    fixedVertices: [source],
    d: snapshot(vertices, distances, predecessors).d,
    pred: snapshot(vertices, distances, predecessors).pred,
    calculations: [`d(${source}) = 0`, `d(i) = +∞ pour tout i ≠ ${source}`],
    relaxations: [],
    updates: [],
  });

  visited.add(source);
  let selectedForUpdate = source;
  for (let iteration = 1; iteration < vertices.length; iteration += 1) {
    const updates = [];
    const calculations = [];
    const relaxations = [];

    outgoingEdges(graph, selectedForUpdate)
      .forEach((edge) => {
        if (visited.has(edge.to)) return;
        const oldValue = distances[edge.to];
        const baseDistance = distances[selectedForUpdate];
        const candidate = baseDistance + edge.weight;
        const oldText = formatOldValue(oldValue);
        const candidateText = formatOldValue(candidate);
        const chosenValue = Number.isFinite(oldValue)
          ? Math.min(oldValue, candidate)
          : candidate;
        const chosenText = formatOldValue(chosenValue);
        const improved = candidate < oldValue;

        calculations.push(
          `d(${edge.to}) = min{d(${edge.to}); d(${selectedForUpdate}) + d(${selectedForUpdate},${edge.to})} `
          + `= min{${oldText}, ${baseDistance} + ${edge.weight}} `
          + `= min{${oldText}, ${candidateText}} = ${chosenText}`
        );
        relaxations.push({
          from: selectedForUpdate,
          to: edge.to,
          weight: edge.weight,
          oldValue: Number.isFinite(oldValue) ? oldValue : null,
          baseDistance,
          candidate,
          result: chosenValue,
          updated: improved,
        });
        if (improved) {
          distances[edge.to] = candidate;
          predecessors[edge.to] = selectedForUpdate;
          updates.push(`d(${edge.to}) ← ${candidate} via ${selectedForUpdate}`);
        }
      });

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

    const state = snapshot(vertices, distances, predecessors);
    trace.push({
      iteration,
      label: String(iteration),
      selected,
      selectedCost: bestDistance,
      fixedVertices: [...visited],
      d: state.d,
      pred: state.pred,
      calculations,
      relaxations,
      updates,
    });
    selectedForUpdate = selected;
  }

  const path = reconstructPath(predecessors, source, destination);
  const cost = Number.isFinite(distances[destination]) ? distances[destination] : null;
  const sum = path.length > 1 ? distanceSumFormula(graph, path) : null;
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
    sum,
    reachable: path.length > 0,
  };
}

