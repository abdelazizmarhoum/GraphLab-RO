/**
 * graph/model.js
 * Format canonique du graphe — contrat unique entre l'éditeur,
 * les parseurs, les algorithmes, SQLite, le serveur et le visualiseur.
 *
 * Structure :
 * {
 *   directed : boolean   — true = orienté (arcs), false = non orienté (arêtes)
 *   weighted : boolean   — true = valué (poids sur chaque arête)
 *   vertices : string[]  — liste des identifiants de sommets (ordre stable)
 *   edges    : Edge[]    — liste des arêtes / arcs
 * }
 *
 * Edge :
 * {
 *   from   : string
 *   to     : string
 *   weight : number | null   — null si non valué
 * }
 */

/**
 * Crée un graphe vide avec les options données.
 * @param {boolean} directed
 * @param {boolean} weighted
 * @returns {GraphModel}
 */
export function createGraph(directed = false, weighted = false) {
  return {
    directed: Boolean(directed),
    weighted: Boolean(weighted),
    vertices: [],
    edges: [],
  };
}

/**
 * Ajoute un sommet au graphe (sans doublon).
 * @param {GraphModel} graph
 * @param {string} id
 * @returns {GraphModel} nouveau graphe (immuable)
 */
export function addVertex(graph, id) {
  if (graph.vertices.includes(id)) return graph;
  return { ...graph, vertices: [...graph.vertices, id] };
}

/**
 * Supprime un sommet et toutes ses arêtes incidentes.
 * @param {GraphModel} graph
 * @param {string} id
 * @returns {GraphModel}
 */
export function removeVertex(graph, id) {
  return {
    ...graph,
    vertices: graph.vertices.filter((v) => v !== id),
    edges: graph.edges.filter((e) => e.from !== id && e.to !== id),
  };
}

/**
 * Ajoute une arête / un arc.
 * Les boucles (from === to) sont autorisées.
 * Les arcs dupliqués sont autorisés (multigraphe) — c'est la validation
 * qui les signale, pas le modèle qui les bloque.
 *
 * @param {GraphModel} graph
 * @param {string} from
 * @param {string} to
 * @param {number|null} weight  — ignorer si non valué
 * @returns {GraphModel}
 */
export function addEdge(graph, from, to, weight = null) {
  const edge = {
    from,
    to,
    weight: graph.weighted ? (weight ?? null) : null,
  };
  return { ...graph, edges: [...graph.edges, edge] };
}

/**
 * Supprime une arête (première occurrence correspondant à from+to).
 * @param {GraphModel} graph
 * @param {string} from
 * @param {string} to
 * @returns {GraphModel}
 */
export function removeEdge(graph, from, to) {
  const idx = graph.edges.findIndex((e) => e.from === from && e.to === to);
  if (idx === -1) return graph;
  const edges = [...graph.edges];
  edges.splice(idx, 1);
  return { ...graph, edges };
}

/**
 * Met à jour le poids d'une arête (première occurrence correspondant à from+to,
 * ou to+from si le graphe n'est pas orienté).
 * @param {GraphModel} graph
 * @param {string} from
 * @param {string} to
 * @param {number|null} weight
 * @returns {GraphModel}
 */
export function updateEdgeWeight(graph, from, to, weight) {
  const idx = graph.edges.findIndex(
    (e) => (e.from === from && e.to === to) || (!graph.directed && e.from === to && e.to === from)
  );
  if (idx === -1) return graph;
  const edges = [...graph.edges];
  edges[idx] = { ...edges[idx], weight: graph.weighted ? (weight ?? null) : null };
  return { ...graph, edges };
}

/**
 * Sérialise un graphe en chaîne JSON (pour SQLite / API).
 * @param {GraphModel} graph
 * @returns {string}
 */
export function serializeGraph(graph) {
  return JSON.stringify(graph);
}

/**
 * Désérialise une chaîne JSON en objet GraphModel.
 * @param {string} json
 * @returns {GraphModel}
 */
export function deserializeGraph(json) {
  return JSON.parse(json);
}

/**
 * Retourne true si le graphe ne contient aucun sommet.
 * @param {GraphModel} graph
 * @returns {boolean}
 */
export function isEmpty(graph) {
  return graph.vertices.length === 0;
}

/**
 * Retourne le nombre de sommets.
 * @param {GraphModel} graph
 * @returns {number}
 */
export function order(graph) {
  return graph.vertices.length;
}

/**
 * Retourne le nombre d'arêtes / arcs.
 * @param {GraphModel} graph
 * @returns {number}
 */
export function size(graph) {
  return graph.edges.length;
}
