/**
 * algorithms/prim.js
 * Algorithme de Prim — Arbre Couvrant de Poids Minimal (ACM / MST).
 *
 * Démarre depuis un sommet de départ et fait croître l'arbre en ajoutant
 * à chaque étape l'arête de poids minimal reliant l'arbre courant à un sommet non visité.
 */

function validateInput(graph, startVertex) {
  if (!graph || !Array.isArray(graph.vertices) || !Array.isArray(graph.edges)) {
    return { code: 'INVALID_GRAPH', message: 'Le graphe fourni est invalide.' };
  }
  if (graph.directed) {
    return {
      code: 'DIRECTED_GRAPH',
      message: 'Prim exige un graphe non orienté. Désactivez « Orienté » dans l’éditeur.',
    };
  }
  if (!graph.weighted) {
    return {
      code: 'UNWEIGHTED_GRAPH',
      message: 'Prim exige un graphe valué. Activez « Valué » dans l’éditeur.',
    };
  }
  if (graph.vertices.length === 0) {
    return { code: 'EMPTY_GRAPH', message: 'Le graphe ne contient aucun sommet.' };
  }
  if (startVertex && !graph.vertices.includes(startVertex)) {
    return { code: 'INVALID_START', message: 'Le sommet de départ n’existe pas dans le graphe.' };
  }
  const missingWeight = graph.edges.find(
    (edge) => typeof edge.weight !== 'number' || !Number.isFinite(edge.weight)
  );
  if (missingWeight) {
    return { code: 'MISSING_WEIGHT', message: 'Chaque arête doit avoir un poids numérique fini.' };
  }
  return null;
}

export function prim(graph, startVertex = null) {
  const start = startVertex || graph?.vertices?.[0] || '';
  const validationError = validateInput(graph, start);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'prim',
      startVertex: start,
      error: validationError,
      mstEdges: [],
      totalWeight: null,
      trace: [],
    };
  }

  const { vertices, edges } = graph;
  const targetEdges = Math.max(vertices.length - 1, 0);
  const visited = new Set([start]);
  const mstEdges = [];
  const trace = [];
  let runningWeight = 0;
  let step = 0;

  while (visited.size < vertices.length) {
    // Trouver l'arête de poids minimal traversant la coupe (visited, unvisited)
    let bestEdge = null;
    for (const edge of edges) {
      if (edge.from === edge.to) continue;
      const fromIn = visited.has(edge.from);
      const toIn = visited.has(edge.to);
      if (fromIn === toIn) continue;

      const u = fromIn ? edge.from : edge.to;
      const v = fromIn ? edge.to : edge.from;
      if (
        !bestEdge
        || edge.weight < bestEdge.weight
        || (edge.weight === bestEdge.weight && `${u}-${v}`.localeCompare(`${bestEdge.from}-${bestEdge.to}`) < 0)
      ) {
        bestEdge = { from: u, to: v, weight: edge.weight };
      }
    }

    if (!bestEdge) {
      // Graphe non connexe : reprendre sur le prochain sommet non visité (forêt couvrante)
      const nextUnvisited = vertices.find((v) => !visited.has(v));
      if (!nextUnvisited) break;
      visited.add(nextUnvisited);
      continue;
    }

    step += 1;
    visited.add(bestEdge.to);
    mstEdges.push(bestEdge);
    runningWeight += bestEdge.weight;
    trace.push({
      step,
      from: bestEdge.from,
      to: bestEdge.to,
      weight: bestEdge.weight,
      decision: 'accepted',
      reason: `Arête frontière la plus légère depuis l’arbre courant → ajoute le sommet ${bestEdge.to} (${mstEdges.length}/${targetEdges}).`,
      runningWeight,
      selectedCount: mstEdges.length,
    });
  }

  const isConnected = mstEdges.length === targetEdges;
  const componentsCount = vertices.length - mstEdges.length;
  const sum = mstEdges.length > 0
    ? {
        formula: mstEdges.map((e) => `w(${e.from},${e.to})`).join(' + '),
        values: mstEdges.map((e) => e.weight),
        total: runningWeight,
      }
    : null;

  return {
    ok: true,
    algorithm: 'prim',
    startVertex: start,
    mstEdges,
    totalWeight: runningWeight,
    targetEdges,
    isConnected,
    componentsCount,
    sum,
    trace,
  };
}
