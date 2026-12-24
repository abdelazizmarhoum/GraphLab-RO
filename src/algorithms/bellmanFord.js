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
  if (!graph.weighted) {
    return {
      code: 'INVALID_GRAPH',
      message: 'Bellman-Ford exige un graphe valué.',
    };
  }
  if (!graph.vertices.includes(source) || !graph.vertices.includes(destination)) {
    return {
      code: 'INVALID_ENDPOINT',
      message: 'Le sommet source et le sommet destination doivent exister.',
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

function relaxableEdges(graph) {
  const edges = [];
  graph.edges.forEach((edge) => {
    edges.push({ from: edge.from, to: edge.to, weight: edge.weight });
    if (!graph.directed && edge.to !== edge.from) {
      edges.push({ from: edge.to, to: edge.from, weight: edge.weight });
    }
  });
  return edges;
}

function formatOldValue(value) {
  return Number.isFinite(value) ? String(value) : '∞';
}

function distanceSumFormula(graph, path) {
  if (path.length < 2) return null;
  const terms = [];
  const values = [];
  for (let index = 0; index < path.length - 1; index += 1) {
    const from = path[index];
    const to = path[index + 1];
    const weights = graph.edges
      .filter((edge) => (
        (edge.from === from && edge.to === to)
        || (!graph.directed && edge.from === to && edge.to === from)
      ))
      .map((edge) => edge.weight);
    if (weights.length === 0) return null;
    const weight = Math.min(...weights);
    terms.push(`d(${from},${to})`);
    values.push(weight);
  }
  return {
    formula: terms.join(' + '),
    values,
    total: values.reduce((sum, value) => sum + value, 0),
  };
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
    phase: 'initialization',
  });

  const edges = relaxableEdges(graph);

  for (let iteration = 1; iteration < vertices.length; iteration += 1) {
    const updates = [];
    const calculations = [];
    const relaxations = [];
    edges.forEach((edge) => {
      if (!Number.isFinite(distances[edge.from])) return;
      const oldValue = distances[edge.to];
      const baseDistance = distances[edge.from];
      const candidate = baseDistance + edge.weight;
      const oldText = formatOldValue(oldValue);
      const candidateText = formatOldValue(candidate);
      const chosenValue = Number.isFinite(oldValue)
        ? Math.min(oldValue, candidate)
        : candidate;
      const chosenText = formatOldValue(chosenValue);
      const improved = candidate < oldValue;

      calculations.push(
        `d(${edge.to}) = min{d(${edge.to}); d(${edge.from}) + d(${edge.from},${edge.to})} `
        + `= min{${oldText}, ${baseDistance} + ${edge.weight}} `
        + `= min{${oldText}, ${candidateText}} = ${chosenText}`
      );
      relaxations.push({
        from: edge.from,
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
        predecessors[edge.to] = edge.from;
        updates.push(`d(${edge.to}) ← ${candidate} via ${edge.from} (poids ${edge.weight})`);
      }
    });

    const state = snapshot(vertices, distances, predecessors);
    trace.push({
      iteration,
      selected: null,
      label: String(iteration),
      selectedCost: null,
      fixedVertices: [],
      d: state.d,
      pred: state.pred,
      calculations,
      relaxations,
      updates,
      phase: 'relaxation',
    });
    if (updates.length === 0) break;
  }

  const detectionUpdates = [];
  const detectionCalculations = [];
  const detectionRelaxations = [];
  let updatedVertex = null;
  edges.forEach((edge) => {
    if (!Number.isFinite(distances[edge.from])) return;
    const oldValue = distances[edge.to];
    const baseDistance = distances[edge.from];
    const candidate = baseDistance + edge.weight;
    const chosenValue = Number.isFinite(oldValue)
      ? Math.min(oldValue, candidate)
      : candidate;
    const improved = candidate < oldValue;

    detectionCalculations.push(
      `d(${edge.to}) = min{d(${edge.to}); d(${edge.from}) + d(${edge.from},${edge.to})} `
      + `= min{${formatOldValue(oldValue)}, ${baseDistance} + ${edge.weight}} `
      + `= ${formatOldValue(chosenValue)}`
    );
    detectionRelaxations.push({
      from: edge.from,
      to: edge.to,
      weight: edge.weight,
      oldValue: Number.isFinite(oldValue) ? oldValue : null,
      baseDistance,
      candidate,
      result: chosenValue,
      updated: improved,
    });
    if (improved) {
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
    label: 'Détection',
    selectedCost: null,
    fixedVertices: [],
    d: detectionState.d,
    pred: detectionState.pred,
    calculations: detectionCalculations,
    relaxations: detectionRelaxations,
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
  const sum = !hasNegativeCycle && path.length > 1
    ? distanceSumFormula(graph, path)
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
    sum,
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

