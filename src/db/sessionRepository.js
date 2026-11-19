/**
 * db/sessionRepository.js
 * Lecture / écriture de la session utilisateur dans SQLite (table session).
 *
 * La table session a toujours au plus une ligne (id = 1).
 * Le token est également stocké dans expo-secure-store pour la sécurité ;
 * SQLite sert de fallback hors-ligne (lecture sans SecureStore au démarrage).
 */

import * as SecureStore from 'expo-secure-store';

const SECURE_KEY = 'graphlab_jwt';

// ── Helpers SecureStore ───────────────────────────────────────────────────────

export async function saveTokenSecure(token) {
  try {
    await SecureStore.setItemAsync(SECURE_KEY, token);
  } catch {
    // SecureStore peut échouer sur certains émulateurs — on l'ignore silencieusement
  }
}

export async function getTokenSecure() {
  try {
    return await SecureStore.getItemAsync(SECURE_KEY);
  } catch {
    return null;
  }
}

export async function deleteTokenSecure() {
  try {
    await SecureStore.deleteItemAsync(SECURE_KEY);
  } catch {
    // ignore
  }
}

// ── SQLite session ────────────────────────────────────────────────────────────

/**
 * Persiste la session dans SQLite.
 * @param {object} db   — instance SQLiteDatabase (expo-sqlite)
 * @param {{ userId, email, name, token, expiresAt }} session
 */
export async function saveSession(db, { userId, email, name, token, expiresAt }) {
  await db.runAsync(
    `INSERT OR REPLACE INTO session (id, user_id, email, name, token, expires_at)
     VALUES (1, ?, ?, ?, ?, ?)`,
    [userId, email, name ?? '', token, expiresAt]
  );
  await saveTokenSecure(token);
}

/**
 * Lit la session depuis SQLite.
 * @param {object} db
 * @returns {{ userId, email, name, token, expiresAt } | null}
 */
export async function loadSession(db) {
  const row = await db.getFirstAsync(
    'SELECT user_id, email, name, token, expires_at FROM session WHERE id = 1'
  );
  if (!row) return null;
  return {
    userId:    row.user_id,
    email:     row.email,
    name:      row.name,
    token:     row.token,
    expiresAt: row.expires_at,
  };
}

/**
 * Supprime la session de SQLite et de SecureStore.
 * @param {object} db
 */
export async function clearSession(db) {
  await db.runAsync('DELETE FROM session WHERE id = 1');
  await deleteTokenSecure();
}

/**
 * Vérifie si un token JWT est encore valide (sans vérifier la signature —
 * uniquement la date d'expiration côté client).
 * @param {string} expiresAt — ISO string
 * @returns {boolean}
 */
export function isSessionValid(expiresAt) {
  if (!expiresAt) return false;
  return new Date(expiresAt) > new Date();
}
