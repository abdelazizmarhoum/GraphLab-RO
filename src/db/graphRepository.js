/**
 * db/graphRepository.js
 * CRUD complet pour la table saved_graphs (SQLite local).
 *
 * Toutes les fonctions reçoivent l'instance db (expo-sqlite) en paramètre.
 * Les vertices et edges sont sérialisés/désérialisés en JSON.
 */

import 'react-native-get-random-values'; // polyfill for uuid
import { v4 as uuidv4 } from 'uuid';

// ── Helpers ───────────────────────────────────────────────────────────────────

function rowToGraph(row) {
  if (!row) return null;
  return {
    id:        row.id,
    name:      row.name,
    directed:  row.directed === 1,
    weighted:  row.weighted === 1,
    vertices:  JSON.parse(row.vertices_json),
    edges:     JSON.parse(row.edges_json),
    source:    row.source,
    remoteId:  row.remote_id ?? null,
    publicationStatus: row.publication_status ?? 'local',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ── Lecture ───────────────────────────────────────────────────────────────────

/**
 * Retourne tous les graphes locaux, triés par date de modification décroissante.
 * @param {object} db
 * @returns {Promise<SavedGraph[]>}
 */
export async function getAllGraphs(db) {
  const rows = await db.getAllAsync(
    'SELECT * FROM saved_graphs ORDER BY updated_at DESC'
  );
  return rows.map(rowToGraph);
}

/**
 * Retourne un graphe par son id local.
 * @param {object} db
 * @param {string} id
 * @returns {Promise<SavedGraph|null>}
 */
export async function getGraphById(db, id) {
  const row = await db.getFirstAsync(
    'SELECT * FROM saved_graphs WHERE id = ?', [id]
  );
  return rowToGraph(row);
}

// ── Écriture ──────────────────────────────────────────────────────────────────

/**
 * Insère un nouveau graphe. Retourne le graphe avec son id généré.
 * @param {object} db
 * @param {{ name, directed, weighted, vertices, edges, source?, remoteId? }} data
 * @returns {Promise<SavedGraph>}
 */
export async function createGraph(db, { name, directed, weighted, vertices, edges, source = 'local', remoteId = null }) {
  const id  = uuidv4();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO saved_graphs
       (id, name, directed, weighted, vertices_json, edges_json, source, remote_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, name,
      directed ? 1 : 0,
      weighted ? 1 : 0,
      JSON.stringify(vertices),
      JSON.stringify(edges),
      source, remoteId, now, now,
    ]
  );

  return {
    id,
    name,
    directed,
    weighted,
    vertices,
    edges,
    source,
    remoteId,
    publicationStatus: source === 'remote' ? 'published' : 'local',
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Met à jour un graphe existant.
 * @param {object} db
 * @param {string} id
 * @param {{ name?, directed?, weighted?, vertices?, edges? }} data
 * @returns {Promise<void>}
 */
export async function updateGraph(db, id, { name, directed, weighted, vertices, edges }) {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE saved_graphs
     SET name = ?, directed = ?, weighted = ?, vertices_json = ?, edges_json = ?, updated_at = ?
     WHERE id = ?`,
    [
      name,
      directed ? 1 : 0,
      weighted ? 1 : 0,
      JSON.stringify(vertices),
      JSON.stringify(edges),
      now, id,
    ]
  );
}

/**
 * Supprime un graphe local.
 * @param {object} db
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteGraph(db, id) {
  await db.runAsync('DELETE FROM saved_graphs WHERE id = ?', [id]);
}

export async function markGraphPublishing(db, id) {
  await db.runAsync(
    "UPDATE saved_graphs SET publication_status = 'publishing', updated_at = ? WHERE id = ?",
    [new Date().toISOString(), id]
  );
}

export async function markGraphPublished(db, id, remoteId) {
  await db.runAsync(
    `UPDATE saved_graphs
     SET remote_id = ?, publication_status = 'published', updated_at = ?
     WHERE id = ?`,
    [remoteId, new Date().toISOString(), id]
  );
}

export async function markGraphPublicationFailed(db, id) {
  await db.runAsync(
    "UPDATE saved_graphs SET publication_status = 'publication_failed', updated_at = ? WHERE id = ?",
    [new Date().toISOString(), id]
  );
}

// ── Brouillons ────────────────────────────────────────────────────────────────

/**
 * Sauvegarde automatique du brouillon de l'éditeur.
 * @param {object} db
 * @param {{ graphId?, name, directed, weighted, vertices, edges }} draft
 * @returns {Promise<void>}
 */
export async function saveDraft(db, {
  graphId = null,
  name = '',
  directed = false,
  weighted = false,
  vertices,
  edges,
}) {
  const id      = 'draft-current'; // un seul brouillon à la fois
  const savedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT OR REPLACE INTO graph_drafts
       (id, graph_id, name, directed, weighted, vertices_json, edges_json, saved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      graphId,
      name,
      directed ? 1 : 0,
      weighted ? 1 : 0,
      JSON.stringify(vertices),
      JSON.stringify(edges),
      savedAt,
    ]
  );
}

/**
 * Lit le brouillon courant.
 * @param {object} db
 * @returns {Promise<{ graphId, name, vertices, edges, savedAt } | null>}
 */
export async function loadDraft(db) {
  const row = await db.getFirstAsync(
    "SELECT * FROM graph_drafts WHERE id = 'draft-current'"
  );
  if (!row) return null;
  return {
    graphId:  row.graph_id,
    name:     row.name ?? '',
    directed: row.directed === 1,
    weighted: row.weighted === 1,
    vertices: JSON.parse(row.vertices_json),
    edges:    JSON.parse(row.edges_json),
    savedAt:  row.saved_at,
  };
}

/**
 * Efface le brouillon courant.
 * @param {object} db
 * @returns {Promise<void>}
 */
export async function clearDraft(db) {
  await db.runAsync("DELETE FROM graph_drafts WHERE id = 'draft-current'");
}
