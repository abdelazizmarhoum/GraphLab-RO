/**
 * algorithms/floydWarshall.js
 * Algorithme de Floyd–Warshall — Plus courts chemins entre toutes paires de sommets.
 *
 * Produit les matrices de distances D^(0), D^(1), ..., D^(n), les cellules mises à jour
 * à chaque intermédiaire k, la détection de circuit négatif (D[i][i] < 0) et la
 * reconstruction du chemin optimal entre n'importe quelle paire (u, v).
 */

function validateInput(graph) {
  if (!graph || !Array.isArray(graph.vertices) || !Array.isArray(graph.edges)) {
    return { code: 'INVALID_GRAPH', message: 'Le graphe fourni est invalide.' };
  }
  if (!graph.weighted) {
    return { code: 'UNWEIGHTED_GRAPH', message: 'Floyd–Warshall exige un graphe valué.' };
  }
  if (graph.vertices.length === 0) {
    return { code: 'EMPTY_GRAPH', message: 'Le graphe ne contient aucun sommet.' };
  }
  const missingWeight = graph.edges.find(
    (edge) => typeof edge.weight !== 'number' || !Number.isFinite(edge.weight)
  );
  if (missingWeight) {
    return { code: 'MISSING_WEIGHT', message: 'Chaque arête doit avoir un poids numérique fini.' };
  }
  return null;
}

function cloneMatrix(matrix) {
  return matrix.map((row) => row.map((v) => (Number.isFinite(v) ? v : null)));
}

export function reconstructFloydPath(nextMatrix, vertices, from, to) {
  const i = vertices.indexOf(from);
  const j = vertices.indexOf(to);
  if (i === -1 || j === -1 || nextMatrix[i][j] === null) return [];
  const path = [vertices[i]];
  let current = i;
  const seen = new Set([i]);
  while (current !== j) {
    current = nextMatrix[current][j];
    if (current === null || seen.has(current)) return [];
    seen.add(current);
    path.push(vertices[current]);
  }
  return path;
}

export function floydWarshall(graph) {
  const validationError = validateInput(graph);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'floyd_warshall',
      error: validationError,
      trace: [],
    };
  }

  const { vertices, edges, directed } = graph;
  const n = vertices.length;
  const idxMap = new Map(vertices.map((v, i) => [v, i]));

  const dist = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity))
  );
  const next = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? i : null))
  );

  edges.forEach(({ from, to, weight }) => {
    const u = idxMap.get(from);
    const v = idxMap.get(to);
    if (u === undefined || v === undefined) return;
    if (weight < dist[u][v]) {
      dist[u][v] = weight;
      next[u][v] = v;
    }
    if (!directed && u !== v && weight < dist[v][u]) {
      dist[v][u] = weight;
      next[v][u] = u;
    }
  });

  const trace = [
    {
      step: 0,
      label: 'D(0)',
      pivot: null,
      matrix: cloneMatrix(dist),
      updatedCells: [],
    },
  ];

  for (let k = 0; k < n; k += 1) {
    const updatedCells = [];
    for (let i = 0; i < n; i += 1) {
      if (!Number.isFinite(dist[i][k])) continue;
      for (let j = 0; j < n; j += 1) {
        if (!Number.isFinite(dist[k][j])) continue;
        const candidate = dist[i][k] + dist[k][j];
        if (candidate < dist[i][j]) {
          dist[i][j] = candidate;
          next[i][j] = next[i][k];
          updatedCells.push(`${i}-${j}`);
        }
      }
    }
    trace.push({
      step: k + 1,
      label: `D(${k + 1}) [${vertices[k]}]`,
      pivot: vertices[k],
      matrix: cloneMatrix(dist),
      updatedCells,
    });
  }

  const negativeDiagonal = [];
  for (let i = 0; i < n; i += 1) {
    if (dist[i][i] < 0) negativeDiagonal.push(vertices[i]);
  }

  return {
    ok: true,
    algorithm: 'floyd_warshall',
    vertices: [...vertices],
    matrix: cloneMatrix(dist),
    next,
    hasNegativeCycle: negativeDiagonal.length > 0,
    negativeCycleVertices: negativeDiagonal,
    trace,
  };
}
