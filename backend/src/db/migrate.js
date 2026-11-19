/**
 * db/migrate.js
 * Applique le schéma PostgreSQL (src/db/schema.sql).
 * Référencé par le script npm `db:migrate`.
 *
 * Usage :
 *   npm run db:migrate
 *
 * Le script est idempotent : schema.sql n'utilise que CREATE TABLE IF NOT EXISTS
 * et CREATE INDEX IF NOT EXISTS.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import pool from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  if (!process.env.DATABASE_URL) {
    console.error('[migrate] DATABASE_URL manquant — copier .env.example en .env.');
    process.exitCode = 1;
    return;
  }

  try {
    const sql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('[migrate] Schéma PostgreSQL appliqué (users, graphs).');
  } catch (err) {
    console.error('[migrate] Échec :', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

migrate();
