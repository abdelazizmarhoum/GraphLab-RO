/**
 * algorithms/fordFulkerson.js
 * Algorithme de Ford–Fulkerson (DFS) et Edmonds–Karp (BFS) — Flot Maximal & Coupe Minimale.
 *
 * Particularités :
 *   - Stockage du flot par index d'arête (gère sans collision les arcs antiparallèles u→v et v→u).
 *   - Trace pédagogique complète à chaque itération : chemin augmentant, goulot Δ,
 *     mises à jour (+Δ sur arc direct, −Δ sur arc de retour), instantané f/c et graphe résiduel G_f.
 *   - Calcul automatique de la coupe minimale (S, T) et vérification de la conservation du flot.
 */

const MAX_ITERATIONS = 500;

function validateInput(graph, source, sink) {
  if (!graph || !Array.isArray(graph.vertices) || !Array.isArray(graph.edges)) {
    return {
      code: 'INVALID_GRAPH',
      message: 'Le graphe fourni est invalide.',
    };
  }
  if (!graph.directed) {
    return {
      code: 'UNDIRECTED_GRAPH',
      message: 'Ford–Fulkerson exige un graphe orienté. Activez « Orienté » dans l’éditeur.',
    };
  }
  if (!graph.weighted) {
    return {
      code: 'UNWEIGHTED_GRAPH',
      message: 'Ford–Fulkerson exige un graphe valué (capacités). Activez « Valué » dans l’éditeur.',
    };
  }
  if (graph.vertices.length < 2) {
    return {
      code: 'TOO_FEW_VERTICES',
      message: 'Le graphe doit contenir au moins deux sommets (source et puits).',
    };
  }
  if (!graph.vertices.includes(source) || !graph.vertices.includes(sink)) {
    return {
      code: 'INVALID_ENDPOINT',
      message: 'La source et le puits doivent exister dans le graphe.',
    };
  }
  if (source === sink) {
    return {
      code: 'SAME_ENDPOINT',
      message: 'La source et le puits doivent être deux sommets distincts.',
    };
  }
  const invalidEdge = graph.edges.find(
    (edge) => typeof edge.weight !== 'number' || !Number.isFinite(edge.weight) || edge.weight < 0
  );
  if (invalidEdge) {
    return {
      code: 'INVALID_CAPACITY',
      message: 'Toutes les capacités doivent être des nombres finis positifs ou nuls (c ≥ 0).',
      edge: invalidEdge,
    };
  }
  return null;
}

function buildResidualArcs(edges, flows) {
  const residualArcs = [];
  edges.forEach((edge, edgeIndex) => {
    if (edge.from === edge.to) return; // ignorer les boucles
    const capacity = edge.weight;
    const flow = flows[edgeIndex];
    const forwardRes = capacity - flow;
    if (forwardRes > 0) {
      residualArcs.push({
        from: edge.from,
        to: edge.to,
        residual: forwardRes,
        edgeIndex,
        type: 'forward',
      });
    }
    if (flow > 0) {
      residualArcs.push({
        from: edge.to,
        to: edge.from,
        residual: flow,
        edgeIndex,
        type: 'backward',
      });
    }
  });
  return residualArcs;
}

function findAugmentingPathBFS(vertices, residualArcs, source, sink) {
  const adj = Object.fromEntries(vertices.map((v) => [v, []]));
  residualArcs.forEach((arc) => {
    if (adj[arc.from]) adj[arc.from].push(arc);
  });

  const visited = new Set([source]);
  const parentArc = new Map();
  const queue = [source];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === sink) break;

    for (const arc of adj[current]) {
      if (!visited.has(arc.to)) {
        visited.add(arc.to);
        parentArc.set(arc.to, arc);
        queue.push(arc.to);
      }
    }
  }

  if (!visited.has(sink)) return null;

  const path = [];
  let cursor = sink;
  while (cursor !== source) {
    const arc = parentArc.get(cursor);
    path.unshift(arc);
    cursor = arc.from;
  }
  return path;
}

function findAugmentingPathDFS(vertices, residualArcs, source, sink) {
  const adj = Object.fromEntries(vertices.map((v) => [v, []]));
  residualArcs.forEach((arc) => {
    if (adj[arc.from]) adj[arc.from].push(arc);
  });

  const visited = new Set();
  const path = [];

  function dfs(current) {
    if (current === sink) return true;
    visited.add(current);
    for (const arc of adj[current]) {
      if (!visited.has(arc.to)) {
        path.push(arc);
        if (dfs(arc.to)) return true;
        path.pop();
      }
    }
    return false;
  }

  return dfs(source) ? path : null;
}

function computeMinCut(vertices, edges, residualArcs, source) {
  const adj = Object.fromEntries(vertices.map((v) => [v, []]));
  residualArcs.forEach((arc) => {
    if (adj[arc.from]) adj[arc.from].push(arc.to);
  });

  const reachable = new Set([source]);
  const queue = [source];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of adj[current]) {
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  const S = vertices.filter((v) => reachable.has(v));
  const T = vertices.filter((v) => !reachable.has(v));
  const cutEdges = edges
    .filter((e) => e.from !== e.to && reachable.has(e.from) && !reachable.has(e.to))
    .map((e) => ({ from: e.from, to: e.to, capacity: e.weight }));
  const cutCapacity = cutEdges.reduce((sum, e) => sum + e.capacity, 0);

  return { S, T, cutEdges, cutCapacity };
}

function checkFlowConservation(vertices, edges, flows, source, sink) {
  const balance = Object.fromEntries(vertices.map((v) => [v, 0]));
  edges.forEach((edge, i) => {
    if (edge.from === edge.to) return;
    balance[edge.from] -= flows[i];
    balance[edge.to] += flows[i];
  });

  const violations = vertices.filter(
    (v) => v !== source && v !== sink && Math.abs(balance[v]) > 1e-9
  );
  return {
    valid: violations.length === 0,
    violations,
  };
}

function snapshotEdges(edges, flows) {
  return edges
    .map((edge, edgeIndex) => ({
      edgeIndex,
      from: edge.from,
      to: edge.to,
      flow: flows[edgeIndex],
      capacity: edge.weight,
      saturated: edge.weight > 0 && flows[edgeIndex] >= edge.weight,
    }))
    .filter((e) => e.from !== e.to);
}

/**
 * Exécute Ford–Fulkerson (DFS) ou Edmonds–Karp (BFS).
 * @param {object} graph
 * @param {string} source
 * @param {string} sink
 * @param {{ method?: 'bfs' | 'dfs' }} [options]
 */
export function fordFulkerson(graph, source, sink, options = {}) {
  const method = options.method === 'dfs' ? 'dfs' : 'bfs';
  const validationError = validateInput(graph, source, sink);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'ford_fulkerson',
      method,
      source,
      sink,
      error: validationError,
      maxFlow: null,
      trace: [],
    };
  }

  const { vertices, edges } = graph;
  const flows = edges.map(() => 0);
  let totalFlow = 0;
  const trace = [];

  // Step 0: Initial state
  trace.push({
    iteration: 0,
    label: 'Init',
    path: [],
    pathVertices: [],
    bottleneck: 0,
    bottleneckFormula: null,
    usesBackwardEdge: false,
    updates: [],
    edgesSnapshot: snapshotEdges(edges, flows),
    residualSnapshot: buildResidualArcs(edges, flows),
    totalFlow: 0,
  });

  const pathFinder = method === 'dfs' ? findAugmentingPathDFS : findAugmentingPathBFS;

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const residualArcs = buildResidualArcs(edges, flows);
    const path = pathFinder(vertices, residualArcs, source, sink);
    if (!path || path.length === 0) break;

    const residuals = path.map((arc) => arc.residual);
    const bottleneck = Math.min(...residuals);
    const bottleneckFormula = `Δ = min{ ${residuals.join(', ')} } = ${bottleneck}`;
    const usesBackwardEdge = path.some((arc) => arc.type === 'backward');

    const updates = path.map((arc) => {
      const orig = edges[arc.edgeIndex];
      const oldFlow = flows[arc.edgeIndex];
      const newFlow = arc.type === 'forward'
        ? oldFlow + bottleneck
        : oldFlow - bottleneck;
      flows[arc.edgeIndex] = newFlow;
      return {
        edgeIndex: arc.edgeIndex,
        from: orig.from,
        to: orig.to,
        type: arc.type,
        oldFlow,
        newFlow,
        capacity: orig.weight,
        delta: bottleneck,
      };
    });

    totalFlow += bottleneck;
    const pathVertices = [source, ...path.map((arc) => arc.to)];

    trace.push({
      iteration,
      label: String(iteration),
      path: path.map((arc) => ({
        from: arc.from,
        to: arc.to,
        type: arc.type,
        residualBefore: arc.residual,
        edgeIndex: arc.edgeIndex,
      })),
      pathVertices,
      bottleneck,
      bottleneckFormula,
      usesBackwardEdge,
      updates,
      edgesSnapshot: snapshotEdges(edges, flows),
      residualSnapshot: buildResidualArcs(edges, flows),
      totalFlow,
    });
  }

  const finalResidual = buildResidualArcs(edges, flows);
  const minCut = computeMinCut(vertices, edges, finalResidual, source);
  const conservation = checkFlowConservation(vertices, edges, flows, source, sink);

  return {
    ok: true,
    algorithm: 'ford_fulkerson',
    method,
    source,
    sink,
    maxFlow: totalFlow,
    finalEdges: snapshotEdges(edges, flows),
    finalResidual,
    minCut,
    conservation,
    trace,
  };
}
