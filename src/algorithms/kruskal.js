/**
 * algorithms/kruskal.js
 * Algorithme de Kruskal — Arbre Couvrant de Poids Minimal (ACM / MST).
 *
 * Règles :
 *   - Exige un graphe non orienté et valué (poids numériques finis).
 *   - Trie les arêtes par poids croissant.
 *   - Utilise Union-Find (ensembles disjoints) pour rejeter toute arête formant un cycle.
 *   - S'arrête dès que |V| - 1 arêtes sont acceptées (ou toutes vérifiées si non connexe).
 */

function validateInput(graph) {
  if (!graph || !Array.isArray(graph.vertices) || !Array.isArray(graph.edges)) {
    return {
      code: 'INVALID_GRAPH',
      message: 'Le graphe fourni est invalide.',
    };
  }
  if (graph.directed) {
    return {
      code: 'DIRECTED_GRAPH',
      message: 'Kruskal exige un graphe non orienté. Désactivez « Orienté » dans l’éditeur.',
    };
  }
  if (!graph.weighted) {
    return {
      code: 'UNWEIGHTED_GRAPH',
      message: 'Kruskal exige un graphe valué. Activez « Valué » dans l’éditeur.',
    };
  }
  if (graph.vertices.length === 0) {
    return {
      code: 'EMPTY_GRAPH',
      message: 'Le graphe ne contient aucun sommet.',
    };
  }
  const missingWeight = graph.edges.find(
    (edge) => typeof edge.weight !== 'number' || !Number.isFinite(edge.weight)
  );
  if (missingWeight) {
    return {
      code: 'MISSING_WEIGHT',
      message: 'Chaque arête doit avoir un poids numérique fini.',
      edge: missingWeight,
    };
  }
  return null;
}

class UnionFind {
  constructor(vertices) {
    this.parent = Object.fromEntries(vertices.map((v) => [v, v]));
    this.rank = Object.fromEntries(vertices.map((v) => [v, 0]));
    this.components = vertices.length;
  }

  find(v) {
    if (this.parent[v] !== v) {
      this.parent[v] = this.find(this.parent[v]);
    }
    return this.parent[v];
  }

  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

    if (this.rank[rootA] < this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] > this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] += 1;
    }
    this.components -= 1;
    return true;
  }
}

export function kruskal(graph) {
  const validationError = validateInput(graph);
  if (validationError) {
    return {
      ok: false,
      algorithm: 'kruskal',
      error: validationError,
      mstEdges: [],
      totalWeight: null,
      trace: [],
    };
  }

  const { vertices, edges } = graph;
  const targetEdges = Math.max(vertices.length - 1, 0);

  // Tri croissant par poids (avec ordre déterministe en cas d'égalité)
  const sortedEdges = [...edges].sort((a, b) => {
    if (a.weight !== b.weight) return a.weight - b.weight;
    if (a.from !== b.from) return a.from.localeCompare(b.from);
    return a.to.localeCompare(b.to);
  });

  const uf = new UnionFind(vertices);
  const mstEdges = [];
  const trace = [];
  let runningWeight = 0;

  for (let i = 0; i < sortedEdges.length; i += 1) {
    const edge = sortedEdges[i];
    const step = i + 1;

    if (mstEdges.length >= targetEdges) {
      break;
    }

    if (edge.from === edge.to) {
      trace.push({
        step,
        from: edge.from,
        to: edge.to,
        weight: edge.weight,
        decision: 'rejected',
        reason: 'Boucle sur un même sommet (forme un cycle).',
        runningWeight,
        selectedCount: mstEdges.length,
      });
      continue;
    }

    if (uf.union(edge.from, edge.to)) {
      mstEdges.push({ from: edge.from, to: edge.to, weight: edge.weight });
      runningWeight += edge.weight;
      trace.push({
        step,
        from: edge.from,
        to: edge.to,
        weight: edge.weight,
        decision: 'accepted',
        reason: `Relie deux composantes distinctes (${mstEdges.length}/${targetEdges}).`,
        runningWeight,
        selectedCount: mstEdges.length,
      });
    } else {
      trace.push({
        step,
        from: edge.from,
        to: edge.to,
        weight: edge.weight,
        decision: 'rejected',
        reason: `Rejetée : ${edge.from} et ${edge.to} sont déjà reliés (formerait un cycle).`,
        runningWeight,
        selectedCount: mstEdges.length,
      });
    }
  }

  const isConnected = mstEdges.length === targetEdges;
  const sum = mstEdges.length > 0
    ? {
        formula: mstEdges.map((e) => `w(${e.from},${e.to})`).join(' + '),
        values: mstEdges.map((e) => e.weight),
        total: runningWeight,
      }
    : null;

  return {
    ok: true,
    algorithm: 'kruskal',
    mstEdges,
    totalWeight: runningWeight,
    targetEdges,
    isConnected,
    componentsCount: uf.components,
    sum,
    trace,
  };
}
