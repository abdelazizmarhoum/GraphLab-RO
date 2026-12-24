/**
 * db/graphRepository.js
 * CRUD complet pour la table saved_graphs et les brouillons (SQLite local).
 */

import 'react-native-get-random-values';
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
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ── Lecture ───────────────────────────────────────────────────────────────────

export async function getAllGraphs(db) {
  const rows = await db.getAllAsync(
    'SELECT * FROM saved_graphs ORDER BY updated_at DESC'
  );
  return rows.map(rowToGraph);
}

export async function getGraphById(db, id) {
  const row = await db.getFirstAsync(
    'SELECT * FROM saved_graphs WHERE id = ?',
    [id]
  );
  return rowToGraph(row);
}

// ── Écriture ──────────────────────────────────────────────────────────────────

export async function createGraph(db, { name, directed, weighted, vertices, edges }) {
  const id  = uuidv4();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO saved_graphs
       (id, name, directed, weighted, vertices_json, edges_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      name,
      directed ? 1 : 0,
      weighted ? 1 : 0,
      JSON.stringify(vertices),
      JSON.stringify(edges),
      now,
      now,
    ]
  );

  return {
    id,
    name,
    directed,
    weighted,
    vertices,
    edges,
    createdAt: now,
    updatedAt: now,
  };
}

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
      now,
      id,
    ]
  );
}

export async function deleteGraph(db, id) {
  await db.runAsync('DELETE FROM saved_graphs WHERE id = ?', [id]);
}

// ── Brouillons ────────────────────────────────────────────────────────────────

export async function saveDraft(db, {
  graphId = null,
  name = '',
  directed = false,
  weighted = false,
  vertices,
  edges,
}) {
  const id      = 'draft-current';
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

export async function clearDraft(db) {
  await db.runAsync("DELETE FROM graph_drafts WHERE id = 'draft-current'");
}
