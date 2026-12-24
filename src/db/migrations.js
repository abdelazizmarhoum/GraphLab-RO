/**
 * db/migrations.js
 * Création et migration des tables SQLite locales (application 100% locale).
 *
 * Tables :
 *   saved_graphs        — graphes personnels sauvegardés
 *   computation_history — historique local des calculs
 *   graph_drafts        — sauvegarde automatique de l'éditeur
 *   app_settings        — préférences locales (thème, langue)
 */

import * as SQLite from 'expo-sqlite';

export const DB_NAME = 'graphlab.db';

export async function initDatabase() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`PRAGMA journal_mode = WAL;`);
  await db.execAsync(`PRAGMA foreign_keys = ON;`);

  await runMigrations(db);

  return db;
}

export async function runMigrations(db) {
  // Nettoyage de l'ancienne table session (plus d'authentification)
  await db.execAsync(`DROP TABLE IF EXISTS session;`);

  // ── saved_graphs ─────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS saved_graphs (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      directed      INTEGER NOT NULL DEFAULT 0,
      weighted      INTEGER NOT NULL DEFAULT 0,
      vertices_json TEXT NOT NULL,
      edges_json    TEXT NOT NULL,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    );
  `);

  // ── computation_history ───────────────────────────────────────────────────
  // type : 'analyze' | 'dijkstra' | 'bellman_ford' | 'coloring' | 'matrix'
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS computation_history (
      id                  TEXT PRIMARY KEY,
      graph_id            TEXT,
      graph_snapshot_json TEXT NOT NULL,
      type                TEXT NOT NULL,
      params_json         TEXT,
      result_json         TEXT NOT NULL,
      trace_json          TEXT,
      created_at          TEXT NOT NULL
    );
  `);

  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_computation_history_created
    ON computation_history (created_at DESC);
  `);

  // ── graph_drafts ──────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS graph_drafts (
      id            TEXT PRIMARY KEY,
      graph_id      TEXT,
      name          TEXT,
      directed      INTEGER NOT NULL DEFAULT 0,
      weighted      INTEGER NOT NULL DEFAULT 0,
      vertices_json TEXT NOT NULL,
      edges_json    TEXT NOT NULL,
      saved_at      TEXT NOT NULL
    );
  `);

  const draftColumns = await db.getAllAsync('PRAGMA table_info(graph_drafts)');
  const columnNames = new Set(draftColumns.map((column) => column.name));
  if (!columnNames.has('directed')) {
    await db.execAsync(
      'ALTER TABLE graph_drafts ADD COLUMN directed INTEGER NOT NULL DEFAULT 0;'
    );
  }
  if (!columnNames.has('weighted')) {
    await db.execAsync(
      'ALTER TABLE graph_drafts ADD COLUMN weighted INTEGER NOT NULL DEFAULT 0;'
    );
  }

  // ── app_settings ──────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  await db.execAsync(`DELETE FROM app_settings WHERE key = 'server_url';`);

  await db.execAsync(`
    INSERT OR IGNORE INTO app_settings (key, value)
    VALUES
      ('theme',    'system'),
      ('language', 'fr');
  `);
}
