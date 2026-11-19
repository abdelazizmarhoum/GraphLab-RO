/**
 * utils/api.js
 * Client HTTP Axios pour l'API REST GraphLab RO.
 *
 * L'URL de base est chargée dynamiquement depuis SQLite (app_settings)
 * au premier appel, puis mise en cache en mémoire.
 *
 * Gestion automatique des 401 : vide l'authStore et nettoie la session.
 */

import axios from 'axios';

let _baseURL = 'http://localhost:3000/api';
let _onUnauthorized = null; // callback injecté par l'app

/**
 * Met à jour l'URL de base (appelé depuis Paramètres ou au démarrage).
 * @param {string} url
 */
export function setBaseURL(url) {
  _baseURL = url.replace(/\/$/, ''); // supprimer le slash final
  api.defaults.baseURL = _baseURL;
}

/**
 * Injecte le callback à appeler quand le serveur répond 401.
 * @param {() => void} fn
 */
export function setUnauthorizedHandler(fn) {
  _onUnauthorized = fn;
}

/**
 * Met à jour le token Bearer dans les headers par défaut.
 * Passer null pour retirer le header.
 * @param {string|null} token
 */
export function setAuthToken(token) {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
}

// Instance Axios partagée
const api = axios.create({
  baseURL: _baseURL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Intercepteur réponse : gère les 401 globalement
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof _onUnauthorized === 'function') {
      _onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// ── Méthodes Auth ─────────────────────────────────────────────────────────────

export const authAPI = {
  register: (email, password, name) =>
    api.post('/auth/register', { email, password, name }),

  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  me: () =>
    api.get('/auth/me'),
};

// ── Méthodes Collection ───────────────────────────────────────────────────────

export const graphsAPI = {
  list: (limit = 20, offset = 0) =>
    api.get('/graphs', { params: { limit, offset } }),

  get: (id) =>
    api.get(`/graphs/${id}`),

  publish: (graph) =>
    api.post('/graphs', graph),
};

// ── Health ────────────────────────────────────────────────────────────────────

export const healthAPI = {
  check: () =>
    api.get('/health', { timeout: 3000 }),
};

export default api;
