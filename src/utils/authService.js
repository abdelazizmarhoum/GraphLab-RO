/**
 * utils/authService.js
 * Couche service pour l'authentification.
 *
 * Coordonne : API REST ↔ SQLite (session) ↔ SecureStore ↔ authStore Zustand.
 *
 * Toutes les fonctions reçoivent l'instance `db` (expo-sqlite) en paramètre
 * pour rester testables sans context React.
 */

import { authAPI } from './api';
import { setAuthToken } from './api';
import {
  saveSession,
  loadSession,
  clearSession,
  isSessionValid,
} from '../db/sessionRepository';

/**
 * Extrait la date d'expiration depuis un JWT (sans vérifier la signature).
 * @param {string} token
 * @returns {string} ISO date string
 */
function getExpiresAt(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return new Date(payload.exp * 1000).toISOString();
  } catch {
    // Fallback : 7 jours
    return new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  }
}

/**
 * Inscription d'un nouvel utilisateur.
 * @param {object} db
 * @param {string} email
 * @param {string} password
 * @param {string} name
 * @returns {{ user, token }}
 */
export async function register(db, email, password, name) {
  const { data } = await authAPI.register(email, password, name);
  const { user, token } = data;

  await saveSession(db, {
    userId:    user.id,
    email:     user.email,
    name:      user.name,
    token,
    expiresAt: getExpiresAt(token),
  });

  setAuthToken(token);
  return { user, token };
}

/**
 * Connexion d'un utilisateur existant.
 * @param {object} db
 * @param {string} email
 * @param {string} password
 * @returns {{ user, token }}
 */
export async function login(db, email, password) {
  const { data } = await authAPI.login(email, password);
  const { user, token } = data;

  await saveSession(db, {
    userId:    user.id,
    email:     user.email,
    name:      user.name,
    token,
    expiresAt: getExpiresAt(token),
  });

  setAuthToken(token);
  return { user, token };
}

/**
 * Déconnexion : vide SQLite, SecureStore et le header Axios.
 * @param {object} db
 */
export async function logout(db) {
  await clearSession(db);
  setAuthToken(null);
}

/**
 * Restaure la session au démarrage depuis SQLite (sans réseau).
 * Retourne la session si elle est encore valide, null sinon.
 * @param {object} db
 * @returns {{ userId, email, name, token } | null}
 */
export async function restoreSession(db) {
  const session = await loadSession(db);
  if (!session) return null;
  if (!isSessionValid(session.expiresAt)) {
    await clearSession(db);
    return null;
  }
  setAuthToken(session.token);
  return session;
}
