/**
 * db/pool.js
 * Pool de connexions PostgreSQL (node-postgres).
 * Toutes les requêtes passent par ce module.
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // En production, ajouter ssl: { rejectUnauthorized: false }
});

pool.on('error', (err) => {
  console.error('[DB] Erreur inattendue sur un client inactif :', err.message);
});

export default pool;
