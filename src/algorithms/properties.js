/**
 * Graph properties and adjacency-matrix algorithms for Phase 4.
 *
 * The functions in this module do not mutate the graph and return plain
 * serializable objects so their results can be stored in SQLite.
 */

function hasEdge(graph, from, to) {
  return graph.edges.some((edge) => edge.from === from && edge.to === to);
}

function edgeKey(graph, from, to) {
  if (graph.directed) return `${from}\u0000${to}`;
  return [from, to].sort().join('\u0000');
}

function neighborsOf(graph, vertex, directed = graph.directed) {
  const neighbors = new Set();
  graph.edges.forEach((edge) => {
    if (edge.from === vertex) neighbors.add(edge.to);
    if (!directed && edge.to === vertex) neighbors.add(edge.from);
  });
  return [...neighbors];
}

function reachableFrom(graph, start, directed = graph.directed) {
  const visited = new Set([start]);
  const queue = [start];

  while (queue.length > 0) {
    const current = queue.shift();
    neighborsOf(graph, current, directed).forEach((neighbor) => {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    });
  }

  return visited;
}

export function calculateDegrees(graph) {
  const degrees = {};
  graph.vertices.forEach((vertex) => {
    degrees[vertex] = graph.directed
      ? { in: 0, out: 0, total: 0 }
      : 0;
  });

  graph.edges.forEach(({ from, to }) => {
    if (graph.directed) {
      if (degrees[from]) degrees[from].out += 1;
      if (degrees[to]) degrees[to].in += 1;
    } else if (from === to) {
      degrees[from] += 2;
    } else {
      degrees[from] += 1;
      degrees[to] += 1;
    }
  });

  if (graph.directed) {
    graph.vertices.forEach((vertex) => {
      degrees[vertex].total = degrees[vertex].in + degrees[vertex].out;
    });
  }

  return degrees;
}

export function degreeMaximum(graph, degrees = calculateDegrees(graph)) {
  if (graph.vertices.length === 0) return 0;
  return Math.max(...graph.vertices.map((vertex) => (
    graph.directed ? degrees[vertex].total : degrees[vertex]
  )));
}

export function isSimpleGraph(graph) {
  const seen = new Set();
  for (const edge of graph.edges) {
    if (edge.from === edge.to) return false;
    const key = edgeKey(graph, edge.from, edge.to);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export function isConnectedGraph(graph) {
  if (graph.vertices.length <= 1) return true;
  if (!graph.directed) {
    return reachableFrom(graph, graph.vertices[0], false).size === graph.vertices.length;
  }

  return graph.vertices.every((vertex) => (
    reachableFrom(graph, vertex, true).size === graph.vertices.length
  ));
}

export function isCompleteGraph(graph) {
  const vertices = graph.vertices;
  if (vertices.length <= 1) return true;

  if (graph.directed) {
    return vertices.every((from) => (
      vertices.every((to) => from === to || hasEdge(graph, from, to))
    ));
  }

  for (let i = 0; i < vertices.length; i += 1) {
    for (let j = i + 1; j < vertices.length; j += 1) {
      if (!hasEdge(graph, vertices[i], vertices[j])
        && !hasEdge(graph, vertices[j], vertices[i])) {
        return false;
      }
    }
  }
  return true;
}

export function findPath(graph, start, end) {
  if (!graph.vertices.includes(start) || !graph.vertices.includes(end)) return [];
  const previous = new Map([[start, null]]);
  const queue = [start];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === end) break;

    neighborsOf(graph, current, graph.directed).forEach((neighbor) => {
      if (!previous.has(neighbor)) {
        previous.set(neighbor, current);
        queue.push(neighbor);
      }
    });
  }

  if (!previous.has(end)) return [];
  const path = [];
  let current = end;
  while (current !== null) {
    path.unshift(current);
    current = previous.get(current);
  }
  return path;
}

export function findCycle(graph) {
  if (graph.vertices.length === 0) return [];

  if (graph.directed) {
    const visited = new Set();
    const active = new Set();
    const stack = [];

    function visit(vertex) {
      visited.add(vertex);
      active.add(vertex);
      stack.push(vertex);

      for (const neighbor of neighborsOf(graph, vertex, true)) {
        if (!visited.has(neighbor)) {
          const cycle = visit(neighbor);
          if (cycle.length > 0) return cycle;
        } else if (active.has(neighbor)) {
          const start = stack.indexOf(neighbor);
          return [...stack.slice(start), neighbor];
        }
      }

      active.delete(vertex);
      stack.pop();
      return [];
    }

    for (const vertex of graph.vertices) {
      if (!visited.has(vertex)) {
        const cycle = visit(vertex);
        if (cycle.length > 0) return cycle;
      }
    }
    return [];
  }

  const visited = new Set();
  const path = [];

  function visit(vertex, parent) {
    visited.add(vertex);
    path.push(vertex);
    for (const neighbor of neighborsOf(graph, vertex, false)) {
      if (neighbor === parent) continue;
      if (!visited.has(neighbor)) {
        const cycle = visit(neighbor, vertex);
        if (cycle.length > 0) return cycle;
      } else {
        return [neighbor, vertex, neighbor];
      }
    }
    path.pop();
    return [];
  }

  for (const vertex of graph.vertices) {
    if (!visited.has(vertex)) {
      const cycle = visit(vertex, null);
      if (cycle.length > 0) return cycle;
    }
  }
  return [];
}

function nonIsolatedVertices(graph, degrees) {
  return graph.vertices.filter((vertex) => (
    graph.directed
      ? degrees[vertex].in + degrees[vertex].out > 0
      : degrees[vertex] > 0
  ));
}

function weaklyConnectedNonIsolated(graph, vertices) {
  if (vertices.length === 0) return true;
  const reachable = reachableFrom(graph, vertices[0], false);
  return vertices.every((vertex) => reachable.has(vertex));
}

export function classifyEulerian(graph, degrees = calculateDegrees(graph)) {
  const activeVertices = nonIsolatedVertices(graph, degrees);
  if (!weaklyConnectedNonIsolated(graph, activeVertices)) {
    return {
      type: 'none',
      isEulerian: false,
      isSemiEulerian: false,
      reason: 'Le sous-graphe portant les arêtes n’est pas connexe.',
    };
  }

  if (!graph.directed) {
    const oddVertices = graph.vertices.filter((vertex) => degrees[vertex] % 2 !== 0);
    if (oddVertices.length === 0) {
      return {
        type: 'eulerian',
        isEulerian: true,
        isSemiEulerian: false,
        oddVertices,
        reason: 'Tous les degrés sont pairs et le sous-graphe est connexe.',
      };
    }
    if (oddVertices.length === 2) {
      return {
        type: 'semi-eulerian',
        isEulerian: false,
        isSemiEulerian: true,
        oddVertices,
        reason: 'Exactement deux sommets ont un degré impair.',
      };
    }
    return {
      type: 'none',
      isEulerian: false,
      isSemiEulerian: false,
      oddVertices,
      reason: `${oddVertices.length} sommets ont un degré impair.`,
    };
  }

  const unbalanced = graph.vertices.filter((vertex) => (
    degrees[vertex].in !== degrees[vertex].out
  ));
  if (unbalanced.length === 0) {
    return {
      type: 'eulerian',
      isEulerian: true,
      isSemiEulerian: false,
      unbalanced,
      reason: 'Pour chaque sommet, le degré entrant égale le degré sortant.',
    };
  }

  const validSemi = unbalanced.length === 2
    && unbalanced.some((vertex) => degrees[vertex].out === degrees[vertex].in + 1)
    && unbalanced.some((vertex) => degrees[vertex].in === degrees[vertex].out + 1);

  return {
    type: validSemi ? 'semi-eulerian' : 'none',
    isEulerian: false,
    isSemiEulerian: validSemi,
    unbalanced,
    reason: validSemi
      ? 'Un sommet est le départ et un autre est l’arrivée du chemin eulérien.'
      : 'Les degrés entrants et sortants ne permettent pas un chemin eulérien.',
  };
}

function searchHamiltonian(graph, requireCycle) {
  const { vertices } = graph;
  if (vertices.length === 0 || vertices.length > 12) return [];
  const start = vertices[0];
  const path = [start];
  const used = new Set([start]);

  function visit(current) {
    if (path.length === vertices.length) {
      if (!requireCycle || hasEdge(graph, current, start)
        || (!graph.directed && hasEdge(graph, start, current))) {
        return requireCycle ? [...path, start] : [...path];
      }
      return [];
    }

    for (const candidate of vertices) {
      if (used.has(candidate)) continue;
      if (!hasEdge(graph, current, candidate)
        && (graph.directed || !hasEdge(graph, candidate, current))) continue;
      used.add(candidate);
      path.push(candidate);
      const result = visit(candidate);
      if (result.length > 0) return result;
      path.pop();
      used.delete(candidate);
    }
    return [];
  }

  return visit(start);
}

export function classifyHamiltonian(graph) {
  if (graph.vertices.length > 12) {
    return {
      supported: false,
      hasPath: false,
      hasCycle: false,
      path: [],
      cycle: [],
      reason: 'La recherche hamiltonienne est limitée à 12 sommets.',
    };
  }

  const path = searchHamiltonian(graph, false);
  const cycle = searchHamiltonian(graph, true);
  return {
    supported: true,
    hasPath: path.length > 0,
    hasCycle: cycle.length > 0,
    path,
    cycle,
    reason: cycle.length > 0
      ? 'Un circuit hamiltonien a été trouvé.'
      : path.length > 0
        ? 'Un chemin hamiltonien a été trouvé, mais aucun circuit.'
        : 'Aucun chemin hamiltonien trouvé.',
  };
}

export function buildAdjacencyMatrix(graph) {
  const matrix = graph.vertices.map(() => graph.vertices.map(() => 0));
  const indices = new Map(graph.vertices.map((vertex, index) => [vertex, index]));

  graph.edges.forEach(({ from, to }) => {
    const fromIndex = indices.get(from);
    const toIndex = indices.get(to);
    if (fromIndex === undefined || toIndex === undefined) return;

    matrix[fromIndex][toIndex] = 1;
    if (!graph.directed && fromIndex !== toIndex) {
      matrix[toIndex][fromIndex] = 1;
    }
  });

  return { vertices: [...graph.vertices], matrix };
}

export function buildWeightMatrix(graph) {
  const matrix = graph.vertices.map(() => graph.vertices.map(() => null));
  const indices = new Map(graph.vertices.map((vertex, index) => [vertex, index]));

  graph.edges.forEach(({ from, to, weight }) => {
    const fromIndex = indices.get(from);
    const toIndex = indices.get(to);
    if (fromIndex === undefined || toIndex === undefined) return;

    const value = Number.isFinite(weight) ? weight : null;
    if (value === null) return;
    if (matrix[fromIndex][toIndex] === null
      || value < matrix[fromIndex][toIndex]) {
      matrix[fromIndex][toIndex] = value;
    }
    if (!graph.directed && fromIndex !== toIndex
      && (matrix[toIndex][fromIndex] === null
        || value < matrix[toIndex][fromIndex])) {
      matrix[toIndex][fromIndex] = value;
    }
  });

  return { vertices: [...graph.vertices], matrix };
}

export function topologicalSort(graph) {
  if (!graph.directed) {
    return { supported: false, isDag: false, order: [], reason: 'Réservé aux graphes orientés.' };
  }
  const { vertices, edges } = graph;
  const inDegree = Object.fromEntries(vertices.map((v) => [v, 0]));
  const adj = Object.fromEntries(vertices.map((v) => [v, []]));

  edges.forEach(({ from, to }) => {
    if (adj[from] && inDegree[to] !== undefined) {
      adj[from].push(to);
      inDegree[to] += 1;
    }
  });

  const queue = vertices.filter((v) => inDegree[v] === 0);
  const order = [];

  while (queue.length > 0) {
    const current = queue.shift();
    order.push(current);
    adj[current].forEach((next) => {
      inDegree[next] -= 1;
      if (inDegree[next] === 0) queue.push(next);
    });
  }

  const isDag = order.length === vertices.length;
  return {
    supported: true,
    isDag,
    order: isDag ? order : [],
    reason: isDag
      ? 'Le graphe orienté est acyclique (DAG) : un ordre topologique existe.'
      : 'Le graphe contient au moins un circuit : aucun tri topologique n’existe.',
  };
}

export function stronglyConnectedComponents(graph) {
  if (!graph.directed) return [];
  const { vertices } = graph;
  let index = 0;
  const indices = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const stack = [];
  const components = [];

  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of neighborsOf(graph, v, true)) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const comp = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        comp.push(w);
      } while (w !== v);
      components.push(comp.reverse());
    }
  }

  for (const v of vertices) {
    if (!indices.has(v)) strongConnect(v);
  }
  return components;
}

export function analyzeGraph(graph) {
  const degrees = calculateDegrees(graph);
  const cycle = findCycle(graph);
  const eulerian = classifyEulerian(graph, degrees);
  const hamiltonian = classifyHamiltonian(graph);
  const matrix = buildAdjacencyMatrix(graph);
  const weightMatrix = graph.weighted ? buildWeightMatrix(graph) : null;
  const simple = isSimpleGraph(graph);
  const connected = isConnectedGraph(graph);
  const complete = isCompleteGraph(graph);
  const topological = topologicalSort(graph);
  const sccs = stronglyConnectedComponents(graph);

  return {
    order: graph.vertices.length,
    size: graph.edges.length,
    degrees,
    degreeMaximum: degreeMaximum(graph, degrees),
    simple,
    multigraph: !simple,
    connected,
    complete,
    cycle,
    hasCycle: cycle.length > 0,
    eulerian,
    hamiltonian,
    topological,
    sccs,
    neighbors: Object.fromEntries(
      graph.vertices.map((vertex) => [vertex, neighborsOf(graph, vertex)])
    ),
    matrix,
    weightMatrix,
    justifications: {
      simple: simple
        ? 'Aucune boucle ni arête multiple détectée.'
        : 'Le graphe contient une boucle ou des arêtes multiples.',
      connected: connected
        ? 'Tous les sommets sont atteignables selon l’orientation du graphe.'
        : 'Au moins un sommet n’est pas atteignable depuis les autres.',
      complete: complete
        ? 'Toutes les paires de sommets sont adjacentes.'
        : 'Au moins une paire de sommets n’est pas adjacente.',
      cycle: cycle.length > 0
        ? `Cycle détecté : ${cycle.join(' → ')}.`
        : 'Aucun cycle/circuit détecté.',
    },
  };
}

