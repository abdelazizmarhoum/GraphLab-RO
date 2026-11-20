/**
 * db/migrations.js
 * Création et migration des tables SQLite locales.
 *
 * À appeler une seule fois au démarrage de l'application (dans App.js).
 * Utilise l'API asynchrone expo-sqlite.
 *
 * Tables :
 *   saved_graphs        — graphes personnels de l'utilisateur
 *   computation_history — historique des calculs
 *   graph_drafts        — sauvegarde automatique de l'éditeur
 *   session             — session utilisateur (token JWT)
 *   app_settings        — URL du serveur, préférences
 */

import * as SQLite from 'expo-sqlite';

/** Nom de la base de données locale */
export const DB_NAME = 'graphlab.db';

/**
 * Ouvre (ou crée) la base de données et exécute toutes les migrations.
 * @returns {Promise<SQLite.SQLiteDatabase>} instance de la DB prête à l'emploi
 */
export async function initDatabase() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`PRAGMA journal_mode = WAL;`);
  await db.execAsync(`PRAGMA foreign_keys = ON;`);

  await runMigrations(db);

  return db;
}

/**
 * Exécute chaque instruction CREATE TABLE IF NOT EXISTS.
 * Idempotent : peut être appelée plusieurs fois sans effet destructeur.
 * @param {SQLite.SQLiteDatabase} db
 */
export async function runMigrations(db) {
  // ── saved_graphs ─────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS saved_graphs (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      directed      INTEGER NOT NULL DEFAULT 0,
      weighted      INTEGER NOT NULL DEFAULT 0,
      vertices_json TEXT NOT NULL,
      edges_json    TEXT NOT NULL,
      source        TEXT NOT NULL DEFAULT 'local',
      remote_id     TEXT,
      publication_status TEXT NOT NULL DEFAULT 'local',
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    );
  `);

  const savedGraphColumns = await db.getAllAsync('PRAGMA table_info(saved_graphs)');
  const savedGraphColumnNames = new Set(savedGraphColumns.map((column) => column.name));
  if (!savedGraphColumnNames.has('publication_status')) {
    await db.execAsync(
      "ALTER TABLE saved_graphs ADD COLUMN publication_status TEXT NOT NULL DEFAULT 'local';"
    );
  }

  // ── computation_history ───────────────────────────────────────────────────
  // type : 'analyze' | 'dijkstra' | 'bellman_ford' | 'coloring' | 'matrix'
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS computation_history (
      id                  TEXT PRIMARY KEY,
      graph_id            TEXT,
      user_id             TEXT,
      graph_snapshot_json TEXT NOT NULL,
      type                TEXT NOT NULL,
      params_json         TEXT,
      result_json         TEXT NOT NULL,
      trace_json          TEXT,
      created_at          TEXT NOT NULL
    );
  `);

  const historyColumns = await db.getAllAsync('PRAGMA table_info(computation_history)');
  const historyColumnNames = new Set(historyColumns.map((column) => column.name));
  if (!historyColumnNames.has('user_id')) {
    await db.execAsync(
      'ALTER TABLE computation_history ADD COLUMN user_id TEXT;'
    );
  }
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_computation_history_user_created
    ON computation_history (user_id, created_at DESC);
  `);

  // ── graph_drafts ──────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS graph_drafts (
      id            TEXT PRIMARY KEY,
      graph_id      TEXT,
      name          TEXT,
      directed        INTEGER NOT NULL DEFAULT 0,
      weighted        INTEGER NOT NULL DEFAULT 0,
      vertices_json TEXT NOT NULL,
      edges_json    TEXT NOT NULL,
      saved_at      TEXT NOT NULL
    );
  `);

  // Add draft graph options to databases created before Phase 3.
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

  // ── session ───────────────────────────────────────────────────────────────
  // Contrainte id = 1 : une seule ligne (session active)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS session (
      id         INTEGER PRIMARY KEY CHECK (id = 1),
      user_id    TEXT NOT NULL,
      email      TEXT NOT NULL,
      name       TEXT,
      token      TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
  `);

  // ── app_settings ──────────────────────────────────────────────────────────
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Valeurs par défaut des paramètres
  await db.execAsync(`
    INSERT OR IGNORE INTO app_settings (key, value)
    VALUES
      ('server_url', 'http://localhost:3000/api'),
      ('theme',      'light'),
      ('language',   'fr');
  `);
}
